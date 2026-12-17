const { randomUUID } = require('node:crypto');
const { getDb, withTransaction } = require('../config/database');

function formatInvoiceRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    number: row.number,
    issueDate: row.issue_date,
    dueDate: row.due_date,
    amount: Number(row.amount),
    status: row.status,
    orderReference: row.order_reference,
    paidAt: row.paid_at || undefined,
    paymentMethod: row.payment_method || undefined,
    createdAt: row.created_at,
  };
}

function findAllByUser(userId, { status = '' } = {}) {
  const rows = getDb()
    .prepare('SELECT * FROM invoices WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId);

  return rows
    .filter((row) => !status || status === 'All' || row.status === status)
    .map(formatInvoiceRow);
}

function findByIdAndUser(id, userId) {
  const row = getDb()
    .prepare('SELECT * FROM invoices WHERE id = ? AND user_id = ?')
    .get(id, userId);
  return formatInvoiceRow(row);
}

function payInvoice(id, userId, paymentMethod = 'Corporate Card •••• 4242') {
  const existing = getDb()
    .prepare('SELECT * FROM invoices WHERE id = ? AND user_id = ?')
    .get(id, userId);
  if (!existing) return { error: 'NOT_FOUND' };
  if (existing.status === 'Paid') return { error: 'ALREADY_PAID' };

  const now = new Date();
  const paidDate = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const updated = withTransaction((tx) => {
    tx.prepare(
      `UPDATE invoices SET status = 'Paid', paid_at = ?, payment_method = ? WHERE id = ?`
    ).run(paidDate, paymentMethod.trim(), id);

    tx.prepare(
      `INSERT INTO notifications (id, user_id, title, message, type, is_read, created_at)
       VALUES (?, ?, ?, ?, 'invoice', 0, ?)`
    ).run(
      randomUUID(),
      userId,
      `Payment Received for ${existing.number}`,
      `Payment of $${Number(existing.amount).toFixed(2)} via ${paymentMethod.trim()} succeeded.`,
      now.toISOString()
    );

    return formatInvoiceRow(tx.prepare('SELECT * FROM invoices WHERE id = ?').get(id));
  });

  return { invoice: updated };
}

function buildPrintableReceipt(invoice, user) {
  return [
    '========================================',
    '            CAA LOGISTICS               ',
    '         OFFICIAL INVOICE RECEIPT       ',
    '========================================',
    `Invoice Number : ${invoice.number}`,
    `Order Reference: ${invoice.orderReference}`,
    `Account Holder : ${user.name} (${user.company})`,
    `Account Email  : ${user.email}`,
    `Issue Date     : ${invoice.issueDate}`,
    `Due Date       : ${invoice.dueDate}`,
    `Amount         : $${invoice.amount.toFixed(2)}`,
    `Status         : ${invoice.status}`,
    ...(invoice.paidAt ? [`Paid Date      : ${invoice.paidAt}`] : []),
    ...(invoice.paymentMethod ? [`Payment Method : ${invoice.paymentMethod}`] : []),
    '========================================',
    'Thank you for shipping with CAA Logistics.',
  ].join('\n');
}

module.exports = {
  findAllByUser,
  findByIdAndUser,
  payInvoice,
  buildPrintableReceipt,
};
