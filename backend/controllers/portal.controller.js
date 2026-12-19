const { checkDatabaseHealth, getDatabaseMode } = require('../config/database');
const ShipmentModel = require('../models/Shipment.model');
const InvoiceModel = require('../models/Invoice.model');
const TicketModel = require('../models/Ticket.model');
const NotificationModel = require('../models/Notification.model');
const { sendSuccess } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');

const WEEKLY_ACTIVITY = [
  { day: 'Mon', delivered: 18, booked: 21 },
  { day: 'Tue', delivered: 26, booked: 28 },
  { day: 'Wed', delivered: 22, booked: 24 },
  { day: 'Thu', delivered: 31, booked: 33 },
  { day: 'Fri', delivered: 28, booked: 30 },
  { day: 'Sat', delivered: 16, booked: 18 },
  { day: 'Sun', delivered: 12, booked: 14 },
];

async function getHealth(req, res) {
  const ok = await checkDatabaseHealth();
  if (!ok) {
    throw new AppError('Database unavailable', 503, 'DATABASE_UNAVAILABLE');
  }
  return sendSuccess(res, {
    message: 'CAA Logistics API is healthy',
    data: {
      status: 'ok',
      database: getDatabaseMode(),
      timestamp: new Date().toISOString(),
    },
  });
}

async function getPortal(req, res) {
  const userId = req.user.id;
  const [shipments, invoices, tickets, notifications] = await Promise.all([
    ShipmentModel.findAllByUser(userId),
    InvoiceModel.findAllByUser(userId),
    TicketModel.findAllByUser(userId),
    NotificationModel.findAllByUser(userId),
  ]);

  const deliveredCount = shipments.filter((s) => s.status === 'Delivered').length;
  const activity = WEEKLY_ACTIVITY.map((entry, idx) =>
    idx === WEEKLY_ACTIVITY.length - 1
      ? { ...entry, delivered: entry.delivered + deliveredCount }
      : entry
  );

  return sendSuccess(res, {
    message: 'Portal snapshot loaded',
    data: {
      profile: req.user,
      shipments,
      invoices,
      tickets,
      notifications,
      activity,
    },
  });
}

module.exports = {
  getHealth,
  getPortal,
};
