const express = require('express');
const invoiceController = require('../controllers/invoice.controller');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const { payInvoiceSchema } = require('../validators/schemas');

const router = express.Router();

router.use(authenticate);

router.get('/', invoiceController.list);
router.post('/:id/pay', validate({ body: payInvoiceSchema }), invoiceController.pay);
router.get('/:id/download', invoiceController.download);

module.exports = router;
