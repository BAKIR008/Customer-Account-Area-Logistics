const express = require('express');
const portalRoutes = require('./portal.routes');
const authRoutes = require('./auth.routes');
const shipmentRoutes = require('./shipment.routes');
const invoiceRoutes = require('./invoice.routes');
const ticketRoutes = require('./ticket.routes');
const notificationRoutes = require('./notification.routes');

const router = express.Router();

router.use('/', portalRoutes);
router.use('/auth', authRoutes);
router.use('/shipments', shipmentRoutes);
router.use('/invoices', invoiceRoutes);
router.use('/tickets', ticketRoutes);
router.use('/notifications', notificationRoutes);

module.exports = router;
