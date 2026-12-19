const TicketModel = require('../models/Ticket.model');
const { sendSuccess } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');

async function list(req, res) {
  const tickets = await TicketModel.findAllByUser(req.user.id, {
    status: req.query.status || '',
  });
  return sendSuccess(res, {
    message: 'Support tickets fetched',
    data: { tickets },
  });
}

async function getById(req, res) {
  const ticket = await TicketModel.findByIdAndUser(req.params.id, req.user.id);
  if (!ticket) {
    throw new AppError('Support ticket not found', 404, 'TICKET_NOT_FOUND');
  }
  return sendSuccess(res, {
    message: 'Support ticket fetched',
    data: { ticket },
  });
}

async function create(req, res) {
  const ticket = await TicketModel.createTicket(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: `Support request ${ticket.reference} submitted successfully`,
    data: { ticket },
  });
}

async function reply(req, res) {
  const ticket = await TicketModel.addReply(req.params.id, req.user, req.body.message);
  if (!ticket) {
    throw new AppError('Support ticket not found', 404, 'TICKET_NOT_FOUND');
  }
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Reply added to ticket',
    data: { ticket },
  });
}

async function updateStatus(req, res) {
  const ticket = await TicketModel.updateStatus(req.params.id, req.user.id, req.body.status);
  if (!ticket) {
    throw new AppError('Support ticket not found', 404, 'TICKET_NOT_FOUND');
  }
  return sendSuccess(res, {
    message: `Ticket status updated to ${req.body.status}`,
    data: { ticket },
  });
}

module.exports = {
  list,
  getById,
  create,
  reply,
  updateStatus,
};
