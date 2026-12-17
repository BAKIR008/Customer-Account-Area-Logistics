const { getDb } = require('../config/database');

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

function findAllByUser(userId) {
  const rows = getDb()
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30')
    .all(userId);
  return rows.map(formatNotificationRow);
}

function markAsRead(id, userId) {
  const existing = getDb()
    .prepare('SELECT * FROM notifications WHERE id = ? AND user_id = ?')
    .get(id, userId);
  if (!existing) return null;

  getDb().prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(id);
  return formatNotificationRow(getDb().prepare('SELECT * FROM notifications WHERE id = ?').get(id));
}

function markAllAsRead(userId) {
  getDb().prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(userId);
  return findAllByUser(userId);
}

module.exports = {
  findAllByUser,
  markAsRead,
  markAllAsRead,
};
