const NotificationModel = require('../models/Notification.model');
const { sendSuccess } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');

async function list(req, res) {
  const notifications = await NotificationModel.findAllByUser(req.user.id);
  return sendSuccess(res, {
    message: 'Notifications fetched',
    data: { notifications },
  });
}

async function markRead(req, res) {
  const notification = await NotificationModel.markAsRead(req.params.id, req.user.id);
  if (!notification) {
    throw new AppError('Notification not found', 404, 'NOTIFICATION_NOT_FOUND');
  }
  return sendSuccess(res, {
    message: 'Notification marked as read',
    data: { notification },
  });
}

async function markAllRead(req, res) {
  const notifications = await NotificationModel.markAllAsRead(req.user.id);
  return sendSuccess(res, {
    message: 'All notifications marked as read',
    data: { notifications },
  });
}

module.exports = {
  list,
  markRead,
  markAllRead,
};
