const { execute, queryAll, queryOne } = require('../config/database');

function formatNotificationRow(row) {
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    type: row.type,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

async function findAllByUser(userId) {
  const rows = await queryAll(
    'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30',
    [userId]
  );
  return rows.map(formatNotificationRow);
}

async function markAsRead(id, userId) {
  const existing = await queryOne('SELECT * FROM notifications WHERE id = ? AND user_id = ?', [
    id,
    userId,
  ]);
  if (!existing) return null;

  await execute('UPDATE notifications SET is_read = 1 WHERE id = ?', [id]);
  const updated = await queryOne('SELECT * FROM notifications WHERE id = ?', [id]);
  return formatNotificationRow(updated);
}

async function markAllAsRead(userId) {
  await execute('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [userId]);
  return findAllByUser(userId);
}

module.exports = {
  findAllByUser,
  markAsRead,
  markAllAsRead,
};
