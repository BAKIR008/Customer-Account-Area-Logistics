const { randomUUID } = require('node:crypto');
const { execute, queryOne, withTransaction } = require('../config/database');

function computeInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    company: row.company,
    role: row.role,
    address: row.address,
    initials: row.initials,
    notifications: {
      deliveryUpdates: Boolean(row.notify_delivery_updates),
      invoiceAlerts: Boolean(row.notify_invoice_alerts),
      serviceNews: Boolean(row.notify_service_news),
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function findById(id) {
  const row = await queryOne('SELECT * FROM users WHERE id = ?', [id]);
  return formatUserRow(row);
}

async function findAuthRecordByEmail(email) {
  return queryOne('SELECT * FROM users WHERE lower(email) = lower(?)', [String(email).trim()]);
}

async function findAuthRecordById(id) {
  return queryOne('SELECT * FROM users WHERE id = ?', [id]);
}

async function create({
  name,
  email,
  passwordHash,
  company = 'Customer Account',
  phone = '',
  address = '',
}) {
  const now = new Date().toISOString();
  const id = `usr_${randomUUID().slice(0, 8)}`;
  const initials = computeInitials(name);
  const normalizedEmail = String(email).trim().toLowerCase();

  return withTransaction(async (tx) => {
    await tx.execute(
      `INSERT INTO users (
        id, name, email, password_hash, phone, company, role, address, initials,
        notify_delivery_updates, notify_invoice_alerts, notify_service_news, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 0, ?, ?)`,
      [
        id,
        name.trim(),
        normalizedEmail,
        passwordHash,
        phone.trim(),
        company.trim(),
        'Customer',
        address.trim(),
        initials,
        now,
        now,
      ]
    );

    await tx.execute(
      `INSERT INTO notifications (id, user_id, title, message, type, is_read, created_at)
       VALUES (?, ?, ?, ?, 'system', 0, ?)`,
      [
        randomUUID(),
        id,
        'Welcome to CAA Logistics Portal',
        'Your customer portal account is active. You can book shipments, track deliveries, and manage invoices anytime.',
        now,
      ]
    );

    const created = await tx.queryOne('SELECT * FROM users WHERE id = ?', [id]);
    return formatUserRow(created);
  });
}

async function updateProfile(userId, updates) {
  const existing = await queryOne('SELECT * FROM users WHERE id = ?', [userId]);
  if (!existing) return null;

  const nextName = updates.name !== undefined ? updates.name.trim() : existing.name;
  const nextPhone = updates.phone !== undefined ? updates.phone.trim() : existing.phone;
  const nextCompany = updates.company !== undefined ? updates.company.trim() : existing.company;
  const nextRole = updates.role !== undefined ? updates.role.trim() : existing.role;
  const nextAddress = updates.address !== undefined ? updates.address.trim() : existing.address;
  const nextInitials = computeInitials(nextName);
  const notif = updates.notifications || {};
  const notifyDelivery =
    notif.deliveryUpdates !== undefined
      ? notif.deliveryUpdates
        ? 1
        : 0
      : existing.notify_delivery_updates;
  const notifyInvoice =
    notif.invoiceAlerts !== undefined ? (notif.invoiceAlerts ? 1 : 0) : existing.notify_invoice_alerts;
  const notifyNews =
    notif.serviceNews !== undefined ? (notif.serviceNews ? 1 : 0) : existing.notify_service_news;
  const now = new Date().toISOString();

  await execute(
    `UPDATE users SET
      name = ?, phone = ?, company = ?, role = ?, address = ?, initials = ?,
      notify_delivery_updates = ?, notify_invoice_alerts = ?, notify_service_news = ?, updated_at = ?
     WHERE id = ?`,
    [
      nextName,
      nextPhone,
      nextCompany,
      nextRole,
      nextAddress,
      nextInitials,
      notifyDelivery,
      notifyInvoice,
      notifyNews,
      now,
      userId,
    ]
  );

  return findById(userId);
}

async function updatePassword(userId, passwordHash) {
  const now = new Date().toISOString();
  await execute('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [
    passwordHash,
    now,
    userId,
  ]);
}

module.exports = {
  formatUserRow,
  findById,
  findAuthRecordByEmail,
  findAuthRecordById,
  create,
  updateProfile,
  updatePassword,
};
