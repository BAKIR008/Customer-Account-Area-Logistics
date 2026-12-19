const { randomUUID } = require('node:crypto');
const { queryAll, queryOne, withTransaction } = require('../config/database');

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

async function findAllByUser(userId, { status = '' } = {}) {
  const rows = await queryAll('SELECT * FROM invoices WHERE user_id = ? ORDER BY created_at DESC', [
    userId,
  ]);

  return rows
    .filter((row) => !status || status === 'All' || row.status === status)
    .map(formatInvoiceRow);
}

async function findByIdAndUser(id, userId) {
  const row = await queryOne('SELECT * FROM invoices WHERE id = ? AND user_id = ?', [id, userId]);
  return formatInvoiceRow(row);
}

async function payInvoice(id, userId, paymentMethod = 'Corporate Card •••• 4242') {
  const existing = await queryOne('SELECT * FROM invoices WHERE id = ? AND user_id = ?', [
    id,
    userId,
  ]);
  if (!existing) return { error: 'NOT_FOUND' };
  if (existing.status === 'Paid') return { error: 'ALREADY_PAID' };

  const now = new Date();
  const paidDate = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const updated = await withTransaction(async (tx) => {
    await tx.execute(
      `UPDATE invoices SET status = 'Paid', paid_at = ?, payment_method = ? WHERE id = ?`,
      [paidDate, paymentMethod.trim(), id]
    );

    await tx.execute(
      `INSERT INTO notifications (id, user_id, title, message, type, is_read, created_at)
       VALUES (?, ?, ?, ?, 'invoice', 0, ?)`,
      [
        randomUUID(),
        userId,
        `Payment Received for ${existing.number}`,
        `Payment of $${Number(existing.amount).toFixed(2)} via ${paymentMethod.trim()} succeeded.`,
        now.toISOString(),
      ]
    );

    const row = await tx.queryOne('SELECT * FROM invoices WHERE id = ?', [id]);
    return formatInvoiceRow(row);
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
