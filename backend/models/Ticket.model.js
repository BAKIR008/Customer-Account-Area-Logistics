const { randomUUID } = require('node:crypto');
const { getDb, withTransaction } = require('../config/database');

function getMessagesForTicket(ticketId) {
  return getDb()
    .prepare(
      `SELECT id, sender_name AS senderName, sender_type AS senderType, message, created_at AS createdAt
       FROM ticket_messages
       WHERE ticket_id = ?
       ORDER BY created_at ASC`
    )
    .all(ticketId);
}

function formatTicketRow(row, includeMessages = false) {
  if (!row) return null;
  const formatted = {
    id: row.id,
    userId: row.user_id,
    reference: row.reference,
    subject: row.subject,
    category: row.category,
    status: row.status,
    updatedAt: row.updated_at,
    orderReference: row.order_reference || undefined,
    priority: row.priority,
    description: row.description,
    createdAt: row.created_at,
  };
  if (includeMessages) {
    formatted.messages = getMessagesForTicket(row.id);
  }
  return formatted;
}

function findAllByUser(userId, { status = '' } = {}) {
  const rows = getDb()
    .prepare('SELECT * FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId);

  return rows
    .filter((row) => !status || status === 'All' || row.status === status)
    .map((row) => formatTicketRow(row, true));
}

function findByIdAndUser(id, userId) {
  const row = getDb()
    .prepare('SELECT * FROM support_tickets WHERE id = ? AND user_id = ?')
    .get(id, userId);
  return formatTicketRow(row, true);
}

function createTicket(user, payload) {
  const now = new Date().toISOString();
  const ticketId = `tkt_${randomUUID().slice(0, 8)}`;
  const reference = `CAA-S-${String(Math.floor(10000 + Math.random() * 89999))}`;

  return withTransaction((tx) => {
    tx.prepare(
      `INSERT INTO support_tickets (
        id, user_id, reference, subject, category, status, updated_at, order_reference, priority, description, created_at
      ) VALUES (?, ?, ?, ?, ?, 'Open', 'Just now', ?, ?, ?, ?)`
    ).run(
      ticketId,
      user.id,
      reference,
      payload.subject.trim(),
      payload.category || 'General',
      payload.orderReference ? payload.orderReference.trim() : null,
      payload.priority || 'Normal',
      payload.description.trim(),
      now
    );

    tx.prepare(
      `INSERT INTO ticket_messages (id, ticket_id, sender_name, sender_type, message, created_at)
       VALUES (?, ?, ?, 'customer', ?, ?)`
    ).run(randomUUID(), ticketId, user.name, payload.description.trim(), now);

    tx.prepare(
      `INSERT INTO notifications (id, user_id, title, message, type, is_read, created_at)
       VALUES (?, ?, ?, ?, 'support', 0, ?)`
    ).run(
      randomUUID(),
      user.id,
      `Ticket ${reference} Created`,
      `Your support request "${payload.subject.trim()}" has been routed to our Austin dispatch desk.`,
      now
    );

    return formatTicketRow(tx.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId), true);
  });
}

function addReply(ticketId, user, message) {
  const existing = getDb()
    .prepare('SELECT * FROM support_tickets WHERE id = ? AND user_id = ?')
    .get(ticketId, user.id);
  if (!existing) return null;

  const now = new Date().toISOString();
  withTransaction((tx) => {
    tx.prepare(
      `INSERT INTO ticket_messages (id, ticket_id, sender_name, sender_type, message, created_at)
       VALUES (?, ?, ?, 'customer', ?, ?)`
    ).run(randomUUID(), ticketId, user.name, message.trim(), now);

    tx.prepare(
      `UPDATE support_tickets SET status = 'Open', updated_at = 'Just now' WHERE id = ?`
    ).run(ticketId);
  });

  return findByIdAndUser(ticketId, user.id);
}

function updateStatus(ticketId, userId, status) {
  const existing = getDb()
    .prepare('SELECT * FROM support_tickets WHERE id = ? AND user_id = ?')
    .get(ticketId, userId);
  if (!existing) return null;

  getDb()
    .prepare(`UPDATE support_tickets SET status = ?, updated_at = 'Just now' WHERE id = ?`)
    .run(status, ticketId);

  return findByIdAndUser(ticketId, userId);
}

module.exports = {
  findAllByUser,
  findByIdAndUser,
  createTicket,
  addReply,
  updateStatus,
};
