const express = require('express');
const ticketController = require('../controllers/ticket.controller');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const {
  createTicketSchema,
  replyTicketSchema,
  updateTicketStatusSchema,
} = require('../validators/schemas');

const router = express.Router();

router.use(authenticate);

router.get('/', ticketController.list);
router.get('/:id', ticketController.getById);
router.post('/', validate({ body: createTicketSchema }), ticketController.create);
router.post('/:id/messages', validate({ body: replyTicketSchema }), ticketController.reply);
router.patch('/:id/status', validate({ body: updateTicketStatusSchema }), ticketController.updateStatus);

module.exports = router;
