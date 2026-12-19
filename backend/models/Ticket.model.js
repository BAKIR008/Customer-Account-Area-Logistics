const { randomUUID } = require('node:crypto');
const { execute, queryAll, queryOne, withTransaction } = require('../config/database');

async function getMessagesForTicket(ticketId, executor = null) {
  const sql = `SELECT id, sender_name AS senderName, sender_type AS senderType, message, created_at AS createdAt
               FROM ticket_messages
               WHERE ticket_id = ?
               ORDER BY created_at ASC`;
  return executor ? executor.queryAll(sql, [ticketId]) : queryAll(sql, [ticketId]);
}

async function formatTicketRow(row, includeMessages = false, executor = null) {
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
    formatted.messages = await getMessagesForTicket(row.id, executor);
  }
  return formatted;
}

async function findAllByUser(userId, { status = '' } = {}) {
  const rows = await queryAll(
    'SELECT * FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC',
    [userId]
  );

  const filtered = rows.filter(
    (row) => !status || status === 'All' || row.status === status
  );

  if (filtered.length === 0) return [];

  const allMessages = await queryAll(
    `SELECT m.id, m.ticket_id, m.sender_name AS senderName, m.sender_type AS senderType, m.message, m.created_at AS createdAt
     FROM ticket_messages m
     INNER JOIN support_tickets t ON t.id = m.ticket_id
     WHERE t.user_id = ?
     ORDER BY m.created_at ASC`,
    [userId]
  );

  const msgMap = new Map();
  for (const m of allMessages) {
    if (!msgMap.has(m.ticket_id)) {
      msgMap.set(m.ticket_id, []);
    }
    msgMap.get(m.ticket_id).push({
      id: m.id,
      senderName: m.senderName,
      senderType: m.senderType,
      message: m.message,
      createdAt: m.createdAt,
    });
  }

  return filtered.map((row) => ({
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
    messages: msgMap.get(row.id) || [],
  }));
}

async function findByIdAndUser(id, userId) {
  const row = await queryOne('SELECT * FROM support_tickets WHERE id = ? AND user_id = ?', [
    id,
    userId,
  ]);
  return formatTicketRow(row, true);
}

async function createTicket(user, payload) {
  const now = new Date().toISOString();
  const ticketId = `tkt_${randomUUID().slice(0, 8)}`;
  const reference = `CAA-S-${String(Math.floor(10000 + Math.random() * 89999))}`;

  return withTransaction(async (tx) => {
    await tx.execute(
      `INSERT INTO support_tickets (
        id, user_id, reference, subject, category, status, updated_at, order_reference, priority, description, created_at
      ) VALUES (?, ?, ?, ?, ?, 'Open', 'Just now', ?, ?, ?, ?)`,
      [
        ticketId,
        user.id,
        reference,
        payload.subject.trim(),
        payload.category || 'General',
        payload.orderReference ? payload.orderReference.trim() : null,
        payload.priority || 'Normal',
        payload.description.trim(),
        now,
      ]
    );

    await tx.execute(
      `INSERT INTO ticket_messages (id, ticket_id, sender_name, sender_type, message, created_at)
       VALUES (?, ?, ?, 'customer', ?, ?)`,
      [randomUUID(), ticketId, user.name, payload.description.trim(), now]
    );

    await tx.execute(
      `INSERT INTO notifications (id, user_id, title, message, type, is_read, created_at)
       VALUES (?, ?, ?, ?, 'support', 0, ?)`,
      [
        randomUUID(),
        user.id,
        `Ticket ${reference} Created`,
        `Your support request "${payload.subject.trim()}" has been routed to our Austin dispatch desk.`,
        now,
      ]
    );

    const row = await tx.queryOne('SELECT * FROM support_tickets WHERE id = ?', [ticketId]);
    return formatTicketRow(row, true, tx);
  });
}

async function addReply(ticketId, user, message) {
  const existing = await queryOne('SELECT * FROM support_tickets WHERE id = ? AND user_id = ?', [
    ticketId,
    user.id,
  ]);
  if (!existing) return null;

  const now = new Date().toISOString();
  await withTransaction(async (tx) => {
    await tx.execute(
      `INSERT INTO ticket_messages (id, ticket_id, sender_name, sender_type, message, created_at)
       VALUES (?, ?, ?, 'customer', ?, ?)`,
      [randomUUID(), ticketId, user.name, message.trim(), now]
    );

    await tx.execute(
      `UPDATE support_tickets SET status = 'Open', updated_at = 'Just now' WHERE id = ?`,
      [ticketId]
    );
  });

  return findByIdAndUser(ticketId, user.id);
}

async function updateStatus(ticketId, userId, status) {
  const existing = await queryOne('SELECT * FROM support_tickets WHERE id = ? AND user_id = ?', [
    ticketId,
    userId,
  ]);
  if (!existing) return null;

  await execute(`UPDATE support_tickets SET status = ?, updated_at = 'Just now' WHERE id = ?`, [
    status,
    ticketId,
  ]);

  return findByIdAndUser(ticketId, userId);
}

module.exports = {
  findAllByUser,
  findByIdAndUser,
  createTicket,
  addReply,
  updateStatus,
};
