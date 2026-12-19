const { randomUUID } = require('node:crypto');
const { queryAll, queryOne, withTransaction } = require('../config/database');

const SERVICE_PRICING = {
  'Same day': { base: 28.0, perPackage: 6.5, eta: 'Today, 4:00–6:00 PM' },
  Express: { base: 19.5, perPackage: 4.5, eta: 'Tomorrow, 10:00 AM–12:00 PM' },
  Scheduled: { base: 22.0, perPackage: 5.0, eta: 'In 2 days, 9:00–11:00 AM' },
  Standard: { base: 14.0, perPackage: 3.25, eta: 'In 3 business days' },
};

function mapTimelineRows(rows) {
  return rows.map((ev) => ({
    label: ev.label,
    location: ev.location,
    time: ev.time,
    complete: Boolean(ev.complete),
    ...(ev.current ? { current: true } : {}),
  }));
}

async function getTimelineForShipment(shipmentId, executor = null) {
  const sql = `SELECT label, location, time, complete, current
               FROM shipment_timeline_events
               WHERE shipment_id = ?
               ORDER BY sort_order ASC`;
  const rows = executor ? await executor.queryAll(sql, [shipmentId]) : await queryAll(sql, [shipmentId]);
  return mapTimelineRows(rows);
}

async function formatShipmentRow(row, executor = null) {
  if (!row) return null;
  const timeline = await getTimelineForShipment(row.id, executor);
  return {
    id: row.id,
    userId: row.user_id,
    reference: row.reference,
    recipient: row.recipient,
    recipientEmail: row.recipient_email,
    address: row.address,
    city: row.city,
    status: row.status,
    service: row.service,
    date: row.date,
    eta: row.eta,
    progress: Number(row.progress),
    packages: Number(row.packages),
    weight: row.weight,
    price: Number(row.price),
    driver: row.driver || undefined,
    notes: row.notes || '',
    timeline,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function findAllByUser(userId, { q = '', status = '' } = {}) {
  const rows = await queryAll(
    'SELECT * FROM shipments WHERE user_id = ? ORDER BY created_at DESC',
    [userId]
  );

  const search = q.trim().toLowerCase();
  const statusFilter = status.trim();

  const filtered = rows.filter((row) => {
    if (statusFilter && statusFilter !== 'All' && row.status !== statusFilter) {
      return false;
    }
    if (!search) return true;
    return `${row.reference} ${row.recipient} ${row.city} ${row.status} ${row.service}`
      .toLowerCase()
      .includes(search);
  });

  if (filtered.length === 0) return [];

  // Fetch all timeline events for user's shipments in one query to avoid N+1 roundtrips to Turso
  const allEvents = await queryAll(
    `SELECT e.shipment_id, e.label, e.location, e.time, e.complete, e.current
     FROM shipment_timeline_events e
     INNER JOIN shipments s ON s.id = e.shipment_id
     WHERE s.user_id = ?
     ORDER BY e.sort_order ASC`,
    [userId]
  );

  const timelineByShipment = new Map();
  for (const ev of allEvents) {
    if (!timelineByShipment.has(ev.shipment_id)) {
      timelineByShipment.set(ev.shipment_id, []);
    }
    timelineByShipment.get(ev.shipment_id).push(ev);
  }

  return filtered.map((row) => ({
    id: row.id,
    userId: row.user_id,
    reference: row.reference,
    recipient: row.recipient,
    recipientEmail: row.recipient_email,
    address: row.address,
    city: row.city,
    status: row.status,
    service: row.service,
    date: row.date,
    eta: row.eta,
    progress: Number(row.progress),
    packages: Number(row.packages),
    weight: row.weight,
    price: Number(row.price),
    driver: row.driver || undefined,
    notes: row.notes || '',
    timeline: mapTimelineRows(timelineByShipment.get(row.id) || []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

async function findByIdAndUser(id, userId) {
  const row = await queryOne('SELECT * FROM shipments WHERE id = ? AND user_id = ?', [id, userId]);
  return formatShipmentRow(row);
}

async function createBooking(user, payload) {
  const now = new Date();
  const isoNow = now.toISOString();
  const displayDate = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const displayTime = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  const pricing = SERVICE_PRICING[payload.service] || SERVICE_PRICING.Standard;
  const weightKg = parseFloat(String(payload.weight).replace(/[^0-9.]/g, '')) || 1;
  const price = Number(
    (pricing.base + payload.packages * pricing.perPackage + weightKg * 0.85).toFixed(2)
  );

  const shipmentId = `ord_${randomUUID().slice(0, 8)}`;
  const refSuffix = String(Math.floor(8300 + Math.random() * 1600));
  const reference = `CAA-${refSuffix}`;
  const invoiceId = `inv_${randomUUID().slice(0, 8)}`;
  const invoiceNumber = `INV-2026-${Math.floor(1100 + Math.random() * 8800)}`;
  const dueDateObj = new Date(now.getTime() + 14 * 86400000);
  const dueDateStr = dueDateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return withTransaction(async (tx) => {
    await tx.execute(
      `INSERT INTO shipments (
        id, user_id, reference, recipient, recipient_email, address, city, status, service,
        date, eta, progress, packages, weight, price, driver, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        shipmentId,
        user.id,
        reference,
        payload.recipient.trim(),
        (payload.recipientEmail || '').trim(),
        payload.address.trim(),
        payload.city.trim(),
        'Booked',
        payload.service,
        displayDate,
        pricing.eta,
        18,
        payload.packages,
        payload.weight.trim(),
        price,
        null,
        (payload.notes || '').trim(),
        isoNow,
        isoNow,
      ]
    );

    const timelineEvents = [
      {
        label: 'Booking confirmed',
        location: user.company || 'Customer Portal',
        time: `Today, ${displayTime}`,
        complete: 1,
        current: 1,
      },
      {
        label: 'Pickup scheduled',
        location: 'Austin Central Hub',
        time: pricing.eta.split(',')[0],
        complete: 0,
        current: 0,
      },
      {
        label: 'Delivered',
        location: payload.city.trim(),
        time: pricing.eta,
        complete: 0,
        current: 0,
      },
    ];

    for (let idx = 0; idx < timelineEvents.length; idx += 1) {
      const ev = timelineEvents[idx];
      await tx.execute(
        `INSERT INTO shipment_timeline_events (
          id, shipment_id, label, location, time, complete, current, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [randomUUID(), shipmentId, ev.label, ev.location, ev.time, ev.complete, ev.current, idx]
      );
    }

    await tx.execute(
      `INSERT INTO invoices (
        id, user_id, number, issue_date, due_date, amount, status, order_reference, paid_at, payment_method, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'Due', ?, NULL, NULL, ?)`,
      [invoiceId, user.id, invoiceNumber, displayDate, dueDateStr, price, reference, isoNow]
    );

    await tx.execute(
      `INSERT INTO notifications (id, user_id, title, message, type, is_read, created_at)
       VALUES (?, ?, ?, ?, 'delivery', 0, ?)`,
      [
        randomUUID(),
        user.id,
        `Shipment ${reference} Booked`,
        `${payload.service} delivery to ${payload.recipient.trim()} (${payload.city.trim()}) confirmed. Invoice ${invoiceNumber} issued ($${price.toFixed(2)}).`,
        isoNow,
      ]
    );

    const createdRow = await tx.queryOne('SELECT * FROM shipments WHERE id = ?', [shipmentId]);
    return formatShipmentRow(createdRow, tx);
  });
}

async function updateByIdAndUser(id, userId, updates) {
  const existing = await queryOne('SELECT * FROM shipments WHERE id = ? AND user_id = ?', [
    id,
    userId,
  ]);
  if (!existing) return null;

  const now = new Date().toISOString();
  const nextNotes = updates.notes !== undefined ? updates.notes.trim() : existing.notes;
  const nextStatus = updates.status !== undefined ? updates.status : existing.status;

  await withTransaction(async (tx) => {
    await tx.execute('UPDATE shipments SET notes = ?, status = ?, updated_at = ? WHERE id = ?', [
      nextNotes,
      nextStatus,
      now,
      id,
    ]);

    if (updates.status === 'Cancelled' && existing.status !== 'Cancelled') {
      await tx.execute('UPDATE shipment_timeline_events SET current = 0 WHERE shipment_id = ?', [
        id,
      ]);
      const maxRow = await tx.queryOne(
        'SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM shipment_timeline_events WHERE shipment_id = ?',
        [id]
      );
      await tx.execute(
        `INSERT INTO shipment_timeline_events (id, shipment_id, label, location, time, complete, current, sort_order)
         VALUES (?, ?, 'Shipment cancelled', 'Customer Portal', 'Just now', 1, 1, ?)`,
        [randomUUID(), id, Number(maxRow?.max_order || 0) + 1]
      );
    }
  });

  return findByIdAndUser(id, userId);
}

module.exports = {
  findAllByUser,
  findByIdAndUser,
  createBooking,
  updateByIdAndUser,
};
