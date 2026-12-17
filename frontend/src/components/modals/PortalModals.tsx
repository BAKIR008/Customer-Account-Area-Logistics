import { useState } from 'react';
import {
  ArrowDownToLine,
  CheckCircle2,
  CreditCard,
  MapPin,
  MessageSquare,
  Package,
  Send,
  Truck,
  X,
} from 'lucide-react';
import { StatusBadge } from '@/components/shared/status-badge';
import type { BookingInput, Invoice, Order, SupportInput, SupportTicket } from '@/types';

const SERVICE_BASE: Record<BookingInput['service'], { base: number; perPkg: number }> = {
  'Same day': { base: 28, perPkg: 6.5 },
  Express: { base: 19.5, perPkg: 4.5 },
  Scheduled: { base: 22, perPkg: 5 },
  Standard: { base: 14, perPkg: 3.25 },
};

export function BookShipmentModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (input: BookingInput) => Promise<void>;
}) {
  const [form, setForm] = useState<BookingInput>({
    recipient: '',
    recipientEmail: '',
    address: '',
    city: 'Austin, TX 78701',
    service: 'Express',
    packages: 1,
    weight: '2.5 kg',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const weightNum = parseFloat(form.weight.replace(/[^0-9.]/g, '')) || 1;
  const pricing = SERVICE_BASE[form.service];
  const estimate = (pricing.base + form.packages * pricing.perPkg + weightNum * 0.85).toFixed(2);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit(form);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book shipment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="book-title">
        <button className="modal-close" aria-label="Close" onClick={onClose}>
          <X />
        </button>
        <span className="modal-symbol">
          <Package />
        </span>
        <h2 id="book-title">Book new shipment</h2>
        <p>Schedule a courier pickup and generate an automatic tracking reference &amp; invoice.</p>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="modal-grid-2">
            <label>
              Recipient name
              <input
                required
                minLength={2}
                value={form.recipient}
                onChange={(e) => setForm({ ...form, recipient: e.target.value })}
                placeholder="Clara Kent"
              />
            </label>
            <label>
              Recipient email (optional)
              <input
                type="email"
                value={form.recipientEmail}
                onChange={(e) => setForm({ ...form, recipientEmail: e.target.value })}
                placeholder="clara@example.com"
              />
            </label>
            <label>
              Delivery street address
              <input
                required
                minLength={4}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="400 Congress Ave"
              />
            </label>
            <label>
              City, State &amp; ZIP
              <input
                required
                minLength={2}
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Austin, TX 78701"
              />
            </label>
            <label>
              Service tier
              <select
                value={form.service}
                onChange={(e) =>
                  setForm({ ...form, service: e.target.value as BookingInput['service'] })
                }
              >
                <option value="Same day">Same day (4–6 PM)</option>
                <option value="Express">Express (Next morning)</option>
                <option value="Scheduled">Scheduled (2-day window)</option>
                <option value="Standard">Standard (3 business days)</option>
              </select>
            </label>
            <div className="modal-grid-2" style={{ gap: '8px' }}>
              <label>
                Packages
                <input
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={form.packages}
                  onChange={(e) => setForm({ ...form, packages: Number(e.target.value) || 1 })}
                />
              </label>
              <label>
                Total weight
                <input
                  required
                  value={form.weight}
                  onChange={(e) => setForm({ ...form, weight: e.target.value })}
                  placeholder="4.5 kg"
                />
              </label>
            </div>
          </div>

          <label>
            Delivery instructions
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Gate code, dock number, or signature rules..."
            />
          </label>

          <div className="estimate-banner">
            <span>Estimated dispatch rate</span>
            <strong>${estimate}</strong>
          </div>

          <div className="modal-actions">
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary-btn" disabled={saving}>
              {saving ? 'Booking...' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export function ShipmentDetailModal({
  shipment,
  onClose,
  onUpdateNotes,
  onCancelShipment,
}: {
  shipment: Order;
  onClose: () => void;
  onUpdateNotes: (id: string, notes: string) => Promise<void>;
  onCancelShipment: (id: string) => Promise<void>;
}) {
  const [notes, setNotes] = useState(shipment.notes || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSaveNotes = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onUpdateNotes(shipment.id, notes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save notes.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    setError('');
    setSaving(true);
    try {
      await onCancelShipment(shipment.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel shipment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="ship-detail-title">
        <button className="modal-close" aria-label="Close" onClick={onClose}>
          <X />
        </button>

        <div className="detail-modal-top">
          <div>
            <span className="eyebrow" style={{ marginBottom: '4px', display: 'block' }}>
              SHIPMENT TRACKER
            </span>
            <h2 id="ship-detail-title" style={{ margin: 0 }}>
              {shipment.reference} &middot; {shipment.recipient}
            </h2>
          </div>
          <StatusBadge status={shipment.status} />
        </div>

        {error && (
          <div className="auth-error" role="alert" style={{ marginTop: '12px' }}>
            {error}
          </div>
        )}

        <div className="detail-stats-row">
          <div>
            <span>Service</span>
            <b>{shipment.service}</b>
          </div>
          <div>
            <span>Packages / Weight</span>
            <b>
              {shipment.packages} pkg &middot; {shipment.weight}
            </b>
          </div>
          <div>
            <span>Driver</span>
            <b>{shipment.driver || 'Assigning courier'}</b>
          </div>
          <div>
            <span>Charge</span>
            <b>${shipment.price.toFixed(2)}</b>
          </div>
        </div>

        <div className="detail-address-box">
          <MapPin size={16} />
          <div>
            <strong>
              {shipment.address}, {shipment.city}
            </strong>
            <small>ETA: {shipment.eta}</small>
          </div>
        </div>

        <div className="progress-wrap">
          <div className="progress-label">
            <span>Delivery progress</span>
            <b>{shipment.progress}%</b>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${shipment.progress}%` }} />
          </div>
        </div>

        <div className="timeline-section">
          <h4>Tracking timeline</h4>
          <ul className="shipment-timeline">
            {shipment.timeline.map((ev, idx) => (
              <li
                key={`${ev.label}-${idx}`}
                className={`timeline-step ${ev.complete ? 'complete' : ''} ${ev.current ? 'current' : ''}`}
              >
                <span className="timeline-dot" />
                <div>
                  <strong>{ev.label}</strong>
                  <small>
                    {ev.location} &middot; {ev.time}
                  </small>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <form onSubmit={handleSaveNotes} style={{ marginTop: '14px' }}>
          <label>
            Delivery instructions
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add instructions for the driver..."
                style={{ flex: 1 }}
              />
              <button type="submit" className="secondary-btn" disabled={saving}>
                Save note
              </button>
            </div>
          </label>
        </form>

        <div className="modal-actions" style={{ justifyContent: 'space-between', marginTop: '14px' }}>
          {shipment.status === 'Booked' ? (
            <button type="button" className="danger-btn" disabled={saving} onClick={handleCancel}>
              Cancel booking
            </button>
          ) : (
            <span style={{ fontSize: '11px', color: '#84909a' }}>
              <Truck size={13} className="inline-icon" /> Dispatched shipments can be modified via Support.
            </span>
          )}
          <button type="button" className="primary-btn" onClick={onClose}>
            Done
          </button>
        </div>
      </section>
    </div>
  );
}

export function InvoiceDetailModal({
  invoice,
  onClose,
  onPay,
  onDownload,
}: {
  invoice: Invoice;
  onClose: () => void;
  onPay: (id: string, method: string) => Promise<void>;
  onDownload: (invoice: Invoice) => Promise<void>;
}) {
  const [method, setMethod] = useState('Corporate Card •••• 4242');
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');

  const handlePay = async () => {
    setError('');
    setPaying(true);
    try {
      await onPay(invoice.id, method);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed.');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="inv-detail-title">
        <button className="modal-close" aria-label="Close" onClick={onClose}>
          <X />
        </button>
        <div className="detail-modal-top">
          <div>
            <span className="eyebrow" style={{ marginBottom: '4px', display: 'block' }}>
              INVOICE STATEMENT
            </span>
            <h2 id="inv-detail-title" style={{ margin: 0 }}>
              {invoice.number}
            </h2>
          </div>
          <StatusBadge status={invoice.status} />
        </div>

        {error && (
          <div className="auth-error" role="alert" style={{ marginTop: '12px' }}>
            {error}
          </div>
        )}

        <div className="detail-stats-row" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
          <div>
            <span>Order Reference</span>
            <b>{invoice.orderReference}</b>
          </div>
          <div>
            <span>Amount Due</span>
            <b>${invoice.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</b>
          </div>
          <div>
            <span>Issue Date</span>
            <b>{invoice.issueDate}</b>
          </div>
          <div>
            <span>Due Date</span>
            <b>{invoice.dueDate}</b>
          </div>
        </div>

        {invoice.status !== 'Paid' ? (
          <div style={{ marginTop: '14px' }}>
            <label>
              Payment method
              <select value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="Corporate Card •••• 4242">Corporate Card •••• 4242</option>
                <option value="Atlas & Co. ACH Direct Debit">Atlas &amp; Co. ACH Direct Debit</option>
                <option value="Wire Transfer (Net-0)">Wire Transfer (Net-0)</option>
              </select>
            </label>
          </div>
        ) : (
          <div className="notice" style={{ marginTop: '14px', marginBottom: 0 }}>
            <span>
              <CheckCircle2 size={15} className="inline-icon" />
              Paid on {invoice.paidAt || 'record'} ({invoice.paymentMethod || 'Confirmed'})
            </span>
          </div>
        )}

        <div className="modal-actions" style={{ marginTop: '18px' }}>
          <button type="button" className="secondary-btn" onClick={() => void onDownload(invoice)}>
            <ArrowDownToLine size={14} className="inline-icon" /> Download receipt
          </button>
          {invoice.status !== 'Paid' && (
            <button type="button" className="primary-btn" disabled={paying} onClick={handlePay}>
              <CreditCard size={14} className="inline-icon" />
              {paying ? 'Processing...' : `Pay $${invoice.amount.toFixed(2)}`}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

export function SupportRequestModal({
  orders,
  onClose,
  onSubmit,
}: {
  orders: Order[];
  onClose: () => void;
  onSubmit: (input: SupportInput) => Promise<void>;
}) {
  const [form, setForm] = useState<SupportInput>({
    category: 'General',
    orderReference: '',
    priority: 'Normal',
    subject: '',
    description: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit(form);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit support request.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button className="modal-close" aria-label="Close" onClick={onClose}>
          <X />
        </button>
        <span className="modal-symbol">
          <Send />
        </span>
        <h2 id="modal-title">Contact support</h2>
        <p>Tell us how we can help. Our team usually replies within 2 hours.</p>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="modal-grid-2">
            <label>
              Category
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as SupportInput['category'] })
                }
              >
                <option value="General">General</option>
                <option value="Delivery issue">Delivery issue</option>
                <option value="Billing">Billing</option>
                <option value="Documentation">Documentation</option>
              </select>
            </label>
            <label>
              Priority
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm({ ...form, priority: e.target.value as SupportInput['priority'] })
                }
              >
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </label>
          </div>

          <label>
            Related shipment (optional)
            <select
              value={form.orderReference}
              onChange={(e) => setForm({ ...form, orderReference: e.target.value })}
            >
              <option value="">None / General account question</option>
              {orders.map((o) => (
                <option key={o.id} value={o.reference}>
                  {o.reference} — {o.recipient} ({o.status})
                </option>
              ))}
            </select>
          </label>

          <label>
            Subject
            <input
              required
              minLength={4}
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="What do you need help with?"
            />
          </label>
          <label>
            Message
            <textarea
              required
              minLength={10}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Share a few details…"
              rows={4}
            />
          </label>
          <div className="modal-actions">
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary-btn" disabled={saving}>
              {saving ? 'Submitting...' : 'Submit request'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export function TicketThreadModal({
  ticket,
  onClose,
  onReply,
  onStatusChange,
}: {
  ticket: SupportTicket;
  onClose: () => void;
  onReply: (ticketId: string, message: string) => Promise<void>;
  onStatusChange: (ticketId: string, status: SupportTicket['status']) => Promise<void>;
}) {
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSending(true);
    try {
      await onReply(ticket.id, replyText);
      setReplyText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="tkt-thread-title">
        <button className="modal-close" aria-label="Close" onClick={onClose}>
          <X />
        </button>

        <div className="detail-modal-top">
          <div>
            <span className="eyebrow" style={{ marginBottom: '4px', display: 'block' }}>
              {ticket.reference} &middot; {ticket.category} &middot; {ticket.priority} priority
            </span>
            <h2 id="tkt-thread-title" style={{ margin: 0 }}>
              {ticket.subject}
            </h2>
          </div>
          <StatusBadge status={ticket.status} />
        </div>

        <div className="thread-messages">
          {(ticket.messages && ticket.messages.length > 0
            ? ticket.messages
            : [
                {
                  id: 'init',
                  senderName: 'You',
                  senderType: 'customer' as const,
                  message: ticket.description,
                  createdAt: ticket.updatedAt,
                },
              ]
          ).map((msg) => (
            <div key={msg.id} className={`thread-bubble ${msg.senderType}`}>
              <div className="thread-meta">
                <b>{msg.senderName}</b>
                <span>{msg.senderType === 'support' ? 'CAA Support' : 'Customer'}</span>
              </div>
              <p>{msg.message}</p>
            </div>
          ))}
        </div>

        <form onSubmit={handleSend} style={{ marginTop: '12px' }}>
          <label>
            Add reply
            <textarea
              required
              minLength={2}
              rows={2}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write a follow-up message to CAA Support..."
            />
          </label>
          <div className="modal-actions" style={{ justifyContent: 'space-between', marginTop: '10px' }}>
            {ticket.status !== 'Resolved' ? (
              <button
                type="button"
                className="secondary-btn"
                onClick={() => void onStatusChange(ticket.id, 'Resolved')}
              >
                <CheckCircle2 size={14} className="inline-icon" /> Mark resolved
              </button>
            ) : (
              <button
                type="button"
                className="secondary-btn"
                onClick={() => void onStatusChange(ticket.id, 'Open')}
              >
                <MessageSquare size={14} className="inline-icon" /> Reopen ticket
              </button>
            )}
            <button type="submit" className="primary-btn" disabled={sending}>
              <Send size={14} className="inline-icon" /> {sending ? 'Sending...' : 'Send reply'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
