const { randomUUID } = require('node:crypto');
const { ensureSchema, queryOne, withTransaction } = require('./database');
const { hashPasswordSync } = require('../utils/password');

const DEMO_USER_ID = 'usr_1048';
const DEMO_EMAIL = 'olivia@atlasandco.com';
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'Demo@12345';

/**
 * Idempotently seeds the demo customer account (Olivia Martin @ Atlas & Co.),
 * complete with all 6 shipments + timeline events, all 5 invoices,
 * 3 support tickets + thread messages, and live notifications.
 */
async function ensureSeeded() {
  await ensureSchema();

  const existing = await queryOne('SELECT id FROM users WHERE email = ?', [DEMO_EMAIL]);
  if (existing) {
    return existing.id;
  }

  const now = new Date().toISOString();
  const passwordHash = hashPasswordSync(DEMO_PASSWORD);

  await withTransaction(async (tx) => {
    await tx.execute(
      `INSERT INTO users (
        id, name, email, password_hash, phone, company, role, address, initials,
        notify_delivery_updates, notify_invoice_alerts, notify_service_news, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        DEMO_USER_ID,
        'Olivia Martin',
        DEMO_EMAIL,
        passwordHash,
        '+1 (512) 555-0148',
        'Atlas & Co.',
        'Operations Manager',
        '600 Congress Ave, Austin, TX 78701',
        'OM',
        1,
        1,
        0,
        now,
        now,
      ]
    );

    const seedShipments = [
      {
        id: 'ord_8241',
        reference: 'CAA-8241',
        recipient: 'Noah Williams',
        recipientEmail: 'noah.williams@austindesign.example',
        address: '1201 South Congress Ave',
        city: 'Austin, TX 78704',
        status: 'Out for delivery',
        service: 'Same day',
        date: 'Dec 14, 2026',
        eta: 'Today, 10:30–11:30 AM',
        progress: 78,
        packages: 2,
        weight: '8.4 kg',
        price: 48.5,
        driver: 'Marcus T.',
        notes: 'Call recipient 10 minutes before arrival at loading dock.',
        timeline: [
          { label: 'Booking confirmed', location: 'Atlas & Co.', time: 'Today, 7:42 AM', complete: 1, current: 0 },
          { label: 'Picked up', location: 'Austin Central Hub', time: 'Today, 8:16 AM', complete: 1, current: 0 },
          { label: 'Out for delivery', location: 'South Congress, Austin', time: 'Today, 9:04 AM', complete: 1, current: 1 },
          { label: 'Delivered', location: 'Recipient address', time: 'Expected by 11:30 AM', complete: 0, current: 0 },
        ],
      },
      {
        id: 'ord_8238',
        reference: 'CAA-8238',
        recipient: 'Sophia Chen',
        recipientEmail: 'sophia.chen@raineylabs.example',
        address: '88 Rainey Street',
        city: 'Austin, TX 78701',
        status: 'In transit',
        service: 'Express',
        date: 'Dec 14, 2026',
        eta: 'Today, 12:00–1:00 PM',
        progress: 54,
        packages: 1,
        weight: '2.1 kg',
        price: 32.0,
        driver: 'Elena R.',
        notes: 'Use side entrance on Rainey St.',
        timeline: [
          { label: 'Booking confirmed', location: 'Atlas & Co.', time: 'Today, 7:10 AM', complete: 1, current: 0 },
          { label: 'Picked up', location: 'Austin Central Hub', time: 'Today, 8:02 AM', complete: 1, current: 0 },
          { label: 'In transit', location: 'Downtown Austin', time: 'Today, 8:48 AM', complete: 1, current: 1 },
          { label: 'Delivered', location: 'Recipient address', time: 'Expected by 1:00 PM', complete: 0, current: 0 },
        ],
      },
      {
        id: 'ord_8229',
        reference: 'CAA-8229',
        recipient: 'Liam Davis',
        recipientEmail: 'liam.davis@guadalupehealth.example',
        address: '4100 Guadalupe Street',
        city: 'Austin, TX 78751',
        status: 'Booked',
        service: 'Scheduled',
        date: 'Dec 14, 2026',
        eta: 'Tomorrow, 9:00–11:00 AM',
        progress: 18,
        packages: 3,
        weight: '12.8 kg',
        price: 54.75,
        driver: null,
        notes: 'Fragile medical office supplies.',
        timeline: [
          { label: 'Booking confirmed', location: 'Atlas & Co.', time: 'Today, 6:55 AM', complete: 1, current: 1 },
          { label: 'Pickup scheduled', location: 'Austin Central Hub', time: 'Tomorrow, 8:00 AM', complete: 0, current: 0 },
          { label: 'Delivered', location: 'Recipient address', time: 'Expected by 11:00 AM', complete: 0, current: 0 },
        ],
      },
      {
        id: 'ord_8214',
        reference: 'CAA-8214',
        recipient: 'Ava Thompson',
        recipientEmail: 'ava@eastsidedigital.example',
        address: '1717 East 6th Street',
        city: 'Austin, TX 78702',
        status: 'Delayed',
        service: 'Same day',
        date: 'Dec 13, 2026',
        eta: 'Today, 2:00–3:00 PM',
        progress: 62,
        packages: 1,
        weight: '4.6 kg',
        price: 42.25,
        driver: 'Marcus T.',
        notes: 'Rerouted due to East 6th road closure.',
        timeline: [
          { label: 'Booking confirmed', location: 'Atlas & Co.', time: 'Dec 13, 3:20 PM', complete: 1, current: 0 },
          { label: 'Picked up', location: 'Austin East Hub', time: 'Dec 13, 4:05 PM', complete: 1, current: 0 },
          { label: 'Delivery delayed', location: 'East Austin', time: 'Updated today, 8:30 AM', complete: 1, current: 1 },
          { label: 'Delivered', location: 'Recipient address', time: 'Expected by 3:00 PM', complete: 0, current: 0 },
        ],
      },
      {
        id: 'ord_8196',
        reference: 'CAA-8196',
        recipient: 'Ethan Wilson',
        recipientEmail: 'ethan@zilkerventures.example',
        address: '2300 Barton Springs Road',
        city: 'Austin, TX 78746',
        status: 'Delivered',
        service: 'Express',
        date: 'Dec 12, 2026',
        eta: 'Delivered Dec 12, 4:18 PM',
        progress: 100,
        packages: 2,
        weight: '6.2 kg',
        price: 36.0,
        driver: 'Elena R.',
        notes: 'Signed by E. Wilson at reception.',
        timeline: [
          { label: 'Booking confirmed', location: 'Atlas & Co.', time: 'Dec 12, 1:12 PM', complete: 1, current: 0 },
          { label: 'Picked up', location: 'Austin Central Hub', time: 'Dec 12, 2:04 PM', complete: 1, current: 0 },
          { label: 'Out for delivery', location: 'Zilker, Austin', time: 'Dec 12, 3:32 PM', complete: 1, current: 0 },
          { label: 'Delivered', location: 'Received by E. Wilson', time: 'Dec 12, 4:18 PM', complete: 1, current: 1 },
        ],
      },
      {
        id: 'ord_8172',
        reference: 'CAA-8172',
        recipient: 'Mia Anderson',
        recipientEmail: 'mia.a@westcampus.example',
        address: '907 West 24th Street',
        city: 'Austin, TX 78705',
        status: 'Delivered',
        service: 'Standard',
        date: 'Dec 11, 2026',
        eta: 'Delivered Dec 11, 1:06 PM',
        progress: 100,
        packages: 1,
        weight: '1.8 kg',
        price: 24.5,
        driver: 'Devon K.',
        notes: 'Left with front desk concierge.',
        timeline: [
          { label: 'Booking confirmed', location: 'Atlas & Co.', time: 'Dec 11, 8:20 AM', complete: 1, current: 0 },
          { label: 'Picked up', location: 'Austin Central Hub', time: 'Dec 11, 9:16 AM', complete: 1, current: 0 },
          { label: 'Delivered', location: 'Received at front desk', time: 'Dec 11, 1:06 PM', complete: 1, current: 1 },
        ],
      },
    ];

    for (let idx = 0; idx < seedShipments.length; idx += 1) {
      const s = seedShipments[idx];
      const ts = new Date(Date.now() - (seedShipments.length - idx) * 3600000).toISOString();
      await tx.execute(
        `INSERT INTO shipments (
          id, user_id, reference, recipient, recipient_email, address, city, status, service,
          date, eta, progress, packages, weight, price, driver, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          s.id,
          DEMO_USER_ID,
          s.reference,
          s.recipient,
          s.recipientEmail,
          s.address,
          s.city,
          s.status,
          s.service,
          s.date,
          s.eta,
          s.progress,
          s.packages,
          s.weight,
          s.price,
          s.driver,
          s.notes,
          ts,
          ts,
        ]
      );

      for (let tIdx = 0; tIdx < s.timeline.length; tIdx += 1) {
        const ev = s.timeline[tIdx];
        await tx.execute(
          `INSERT INTO shipment_timeline_events (
            id, shipment_id, label, location, time, complete, current, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [randomUUID(), s.id, ev.label, ev.location, ev.time, ev.complete, ev.current, tIdx]
        );
      }
    }

    const seedInvoices = [
      { id: 'inv_1094', number: 'INV-2026-1094', issueDate: 'Dec 13, 2026', dueDate: 'Dec 27, 2026', amount: 748.5, status: 'Due', orderReference: 'CAA-8196', paidAt: null, method: null },
      { id: 'inv_1091', number: 'INV-2026-1091', issueDate: 'Dec 10, 2026', dueDate: 'Dec 24, 2026', amount: 536.0, status: 'Due', orderReference: 'CAA-8172', paidAt: null, method: null },
      { id: 'inv_1078', number: 'INV-2026-1078', issueDate: 'Nov 30, 2026', dueDate: 'Dec 14, 2026', amount: 1284.5, status: 'Overdue', orderReference: 'CAA-8128', paidAt: null, method: null },
      { id: 'inv_1062', number: 'INV-2026-1062', issueDate: 'Nov 18, 2026', dueDate: 'Dec 2, 2026', amount: 926.25, status: 'Paid', orderReference: 'CAA-8044', paidAt: 'Dec 1, 2026', method: 'Corporate ACH' },
      { id: 'inv_1041', number: 'INV-2026-1041', issueDate: 'Nov 2, 2026', dueDate: 'Nov 16, 2026', amount: 1102.75, status: 'Paid', orderReference: 'CAA-7921', paidAt: 'Nov 14, 2026', method: 'Visa •••• 4242' },
    ];

    for (let idx = 0; idx < seedInvoices.length; idx += 1) {
      const inv = seedInvoices[idx];
      await tx.execute(
        `INSERT INTO invoices (
          id, user_id, number, issue_date, due_date, amount, status, order_reference, paid_at, payment_method, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          inv.id,
          DEMO_USER_ID,
          inv.number,
          inv.issueDate,
          inv.dueDate,
          inv.amount,
          inv.status,
          inv.orderReference,
          inv.paidAt,
          inv.method,
          new Date(Date.now() - (seedInvoices.length - idx) * 7200000).toISOString(),
        ]
      );
    }

    const seedTickets = [
      {
        id: 'tkt_318',
        reference: 'CAA-S-0318',
        subject: 'Update delivery instructions',
        category: 'Delivery issue',
        status: 'Open',
        updatedAt: 'Today, 8:42 AM',
        orderReference: 'CAA-8238',
        priority: 'High',
        description: 'Please ask the driver to use the side entrance on Rainey Street.',
        messages: [
          { sender: 'Olivia Martin', type: 'customer', text: 'Please ask the driver to use the side entrance on Rainey Street.' },
          { sender: 'CAA Dispatch', type: 'support', text: 'Received! We have forwarded the entrance note to driver Elena R.' },
        ],
      },
      {
        id: 'tkt_302',
        reference: 'CAA-S-0302',
        subject: 'Copy of proof of delivery',
        category: 'Documentation',
        status: 'Waiting on you',
        updatedAt: 'Dec 12, 3:16 PM',
        orderReference: 'CAA-8196',
        priority: 'Normal',
        description: 'Could you share the signed delivery receipt for CAA-8196?',
        messages: [
          { sender: 'Olivia Martin', type: 'customer', text: 'Could you share the signed delivery receipt for CAA-8196?' },
          { sender: 'CAA Support', type: 'support', text: 'We attached the signed receipt to your account email. Please confirm if you need a notarized copy.' },
        ],
      },
      {
        id: 'tkt_288',
        reference: 'CAA-S-0288',
        subject: 'Invoice account details',
        category: 'Billing',
        status: 'Resolved',
        updatedAt: 'Dec 8, 11:30 AM',
        orderReference: null,
        priority: 'Normal',
        description: 'Please update the billing contact on our Atlas & Co. account.',
        messages: [
          { sender: 'Olivia Martin', type: 'customer', text: 'Please update the billing contact on our Atlas & Co. account.' },
          { sender: 'CAA Billing', type: 'support', text: 'Billing contact updated and confirmed for future statements.' },
        ],
      },
    ];

    for (let idx = 0; idx < seedTickets.length; idx += 1) {
      const t = seedTickets[idx];
      const ts = new Date(Date.now() - (seedTickets.length - idx) * 5400000).toISOString();
      await tx.execute(
        `INSERT INTO support_tickets (
          id, user_id, reference, subject, category, status, updated_at, order_reference, priority, description, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          t.id,
          DEMO_USER_ID,
          t.reference,
          t.subject,
          t.category,
          t.status,
          t.updatedAt,
          t.orderReference,
          t.priority,
          t.description,
          ts,
        ]
      );

      for (let mIdx = 0; mIdx < t.messages.length; mIdx += 1) {
        const m = t.messages[mIdx];
        await tx.execute(
          `INSERT INTO ticket_messages (
            id, ticket_id, sender_name, sender_type, message, created_at
          ) VALUES (?, ?, ?, ?, ?, ?)`,
          [
            randomUUID(),
            t.id,
            m.sender,
            m.type,
            m.text,
            new Date(Date.now() - (seedTickets.length - idx) * 5400000 + mIdx * 600000).toISOString(),
          ]
        );
      }
    }

    const seedNotifications = [
      {
        title: 'Shipment CAA-8241 is Out for Delivery',
        message: 'Driver Marcus T. is en route to Noah Williams (1201 South Congress Ave).',
        type: 'delivery',
        isRead: 0,
      },
      {
        title: 'Invoice INV-2026-1078 is Overdue',
        message: 'Balance of $1,284.50 for CAA-8128 requires payment.',
        type: 'invoice',
        isRead: 0,
      },
      {
        title: 'Support Reply on CAA-S-0318',
        message: 'CAA Dispatch confirmed your delivery note for CAA-8238.',
        type: 'support',
        isRead: 1,
      },
    ];

    for (let idx = 0; idx < seedNotifications.length; idx += 1) {
      const n = seedNotifications[idx];
      await tx.execute(
        `INSERT INTO notifications (id, user_id, title, message, type, is_read, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          randomUUID(),
          DEMO_USER_ID,
          n.title,
          n.message,
          n.type,
          n.isRead,
          new Date(Date.now() - idx * 1800000).toISOString(),
        ]
      );
    }
  });

  return DEMO_USER_ID;
}

if (require.main === module) {
  ensureSeeded()
    .then((userId) => {
      console.log(`CAA Logistics database seeded cleanly (demo user id: ${userId}).`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = {
  DEMO_USER_ID,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  ensureSeeded,
};
