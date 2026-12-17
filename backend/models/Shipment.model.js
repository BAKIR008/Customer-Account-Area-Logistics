const { randomUUID } = require('node:crypto');
const { getDb, withTransaction } = require('../config/database');

const SERVICE_PRICING = {
  'Same day': { base: 28.0, perPackage: 6.5, eta: 'Today, 4:00–6:00 PM' },
  Express: { base: 19.5, perPackage: 4.5, eta: 'Tomorrow, 10:00 AM–12:00 PM' },
  Scheduled: { base: 22.0, perPackage: 5.0, eta: 'In 2 days, 9:00–11:00 AM' },
  Standard: { base: 14.0, perPackage: 3.25, eta: 'In 3 business days' },
};

function getTimelineForShipment(shipmentId) {
  return getDb()
    .prepare(
      `SELECT label, location, time, complete, current
       FROM shipment_timeline_events
       WHERE shipment_id = ?
       ORDER BY sort_order ASC`
    )
    .all(shipmentId)
    .map((ev) => ({
      label: ev.label,
      location: ev.location,
      time: ev.time,
      complete: Boolean(ev.complete),
      ...(ev.current ? { current: true } : {}),
    }));
}

function formatShipmentRow(row) {
  if (!row) return null;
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
    progress: row.progress,
    packages: row.packages,
    weight: row.weight,
    price: row.price,
    driver: row.driver || undefined,
    notes: row.notes || '',
    timeline: getTimelineForShipment(row.id),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function findAllByUser(userId, { q = '', status = '' } = {}) {
  const rows = getDb()
    .prepare('SELECT * FROM shipments WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId);

  const search = q.trim().toLowerCase();
  const statusFilter = status.trim();

  return rows
    .filter((row) => {
      if (statusFilter && statusFilter !== 'All' && row.status !== statusFilter) {
        return false;
      }
      if (!search) return true;
      return `${row.reference} ${row.recipient} ${row.city} ${row.status} ${row.service}`
        .toLowerCase()
        .includes(search);
    })
    .map(formatShipmentRow);
}

function findByIdAndUser(id, userId) {
  const row = getDb()
    .prepare('SELECT * FROM shipments WHERE id = ? AND user_id = ?')
    .get(id, userId);
  return formatShipmentRow(row);
}

function createBooking(user, payload) {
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

  return withTransaction((tx) => {
    tx.prepare(
      `INSERT INTO shipments (
        id, user_id, reference, recipient, recipient_email, address, city, status, service,
        date, eta, progress, packages, weight, price, driver, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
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
      isoNow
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

    const insertEv = tx.prepare(
      `INSERT INTO shipment_timeline_events (
        id, shipment_id, label, location, time, complete, current, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    timelineEvents.forEach((ev, idx) => {
      insertEv.run(randomUUID(), shipmentId, ev.label, ev.location, ev.time, ev.complete, ev.current, idx);
    });

    // Generate corresponding billing invoice automatically
    tx.prepare(
      `INSERT INTO invoices (
        id, user_id, number, issue_date, due_date, amount, status, order_reference, paid_at, payment_method, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'Due', ?, NULL, NULL, ?)`
    ).run(invoiceId, user.id, invoiceNumber, displayDate, dueDateStr, price, reference, isoNow);

    // Notify user
    tx.prepare(
      `INSERT INTO notifications (id, user_id, title, message, type, is_read, created_at)
       VALUES (?, ?, ?, ?, 'delivery', 0, ?)`
    ).run(
      randomUUID(),
      user.id,
      `Shipment ${reference} Booked`,
      `${payload.service} delivery to ${payload.recipient.trim()} (${payload.city.trim()}) confirmed. Invoice ${invoiceNumber} issued ($${price.toFixed(2)}).`,
      isoNow
    );

    return formatShipmentRow(tx.prepare('SELECT * FROM shipments WHERE id = ?').get(shipmentId));
  });
}

function updateByIdAndUser(id, userId, updates) {
  const existing = getDb()
    .prepare('SELECT * FROM shipments WHERE id = ? AND user_id = ?')
    .get(id, userId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const nextNotes = updates.notes !== undefined ? updates.notes.trim() : existing.notes;
  const nextStatus = updates.status !== undefined ? updates.status : existing.status;

  withTransaction((tx) => {
    tx.prepare('UPDATE shipments SET notes = ?, status = ?, updated_at = ? WHERE id = ?').run(
      nextNotes,
      nextStatus,
      now,
      id
    );

    if (updates.status === 'Cancelled' && existing.status !== 'Cancelled') {
      tx.prepare('UPDATE shipment_timeline_events SET current = 0 WHERE shipment_id = ?').run(id);
      const maxOrder = tx
        .prepare('SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM shipment_timeline_events WHERE shipment_id = ?')
        .get(id);
      tx.prepare(
        `INSERT INTO shipment_timeline_events (id, shipment_id, label, location, time, complete, current, sort_order)
         VALUES (?, ?, 'Shipment cancelled', 'Customer Portal', 'Just now', 1, 1, ?)`
      ).run(randomUUID(), id, (maxOrder?.max_order || 0) + 1);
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
