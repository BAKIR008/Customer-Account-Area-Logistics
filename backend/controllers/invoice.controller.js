const InvoiceModel = require('../models/Invoice.model');
const { sendSuccess } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');

async function list(req, res) {
  const invoices = await InvoiceModel.findAllByUser(req.user.id, {
    status: req.query.status || '',
  });
  return sendSuccess(res, {
    message: 'Invoices fetched',
    data: { invoices },
  });
}

async function pay(req, res) {
  const result = await InvoiceModel.payInvoice(req.params.id, req.user.id, req.body.paymentMethod);
  if (result.error === 'NOT_FOUND') {
    throw new AppError('Invoice not found', 404, 'INVOICE_NOT_FOUND');
  }
  if (result.error === 'ALREADY_PAID') {
    throw new AppError('Invoice is already paid', 400, 'INVOICE_ALREADY_PAID');
  }

  return sendSuccess(res, {
    message: `Invoice ${result.invoice.number} paid successfully`,
    data: { invoice: result.invoice },
  });
}

async function download(req, res) {
  const invoice = await InvoiceModel.findByIdAndUser(req.params.id, req.user.id);
  if (!invoice) {
    throw new AppError('Invoice not found', 404, 'INVOICE_NOT_FOUND');
  }

  const content = InvoiceModel.buildPrintableReceipt(invoice, req.user);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${invoice.number}.txt"`);
  return res.status(200).send(content);
}

module.exports = {
  list,
  pay,
  download,
};
