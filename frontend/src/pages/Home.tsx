import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  Bell,
  Box,
  CheckCheck,
  CircleHelp,
  Clock3,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest, downloadInvoiceReceipt } from '@/api/client';
import {
  BookShipmentModal,
  InvoiceDetailModal,
  ShipmentDetailModal,
  SupportRequestModal,
  TicketThreadModal,
} from '@/components/modals/PortalModals';
import { ErrorState, PageSkeleton } from '@/components/shared/states';
import { StatusBadge } from '@/components/shared/status-badge';
import { useAuth } from '@/hooks/use-auth';
import type {
  ActivityPoint,
  BookingInput,
  Invoice,
  NotificationItem,
  Order,
  PortalPayload,
  SupportInput,
  SupportTicket,
  UserProfile,
} from '@/types';

type Section = 'Overview' | 'Shipments' | 'Invoices' | 'Support' | 'Account';

export default function Home() {
  const { user, logout, setUser } = useAuth();
  const [profile, setProfile] = useState<UserProfile>(
    user || {
      id: '',
      name: 'CAA Customer',
      email: '',
      phone: '',
      company: 'Customer',
      role: 'Customer',
      address: '',
      initials: 'CA',
      notifications: { deliveryUpdates: true, invoiceAlerts: true, serviceNews: false },
    }
  );
  const [orders, setOrders] = useState<Order[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [ticketList, setTicketList] = useState<SupportTicket[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activity, setActivity] = useState<ActivityPoint[]>([]);
  const [section, setSection] = useState<Section>('Overview');
  const [query, setQuery] = useState('');
  const [shipmentStatusFilter, setShipmentStatusFilter] = useState('All');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState('All');
  const [ticketStatusFilter, setTicketStatusFilter] = useState('All');

  const [showBookModal, setShowBookModal] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState<Order | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);

  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);

  // Account profile form states
  const [profileForm, setProfileForm] = useState({
    name: profile.name,
    phone: profile.phone,
    company: profile.company,
    role: profile.role,
    address: profile.address,
    notifications: { ...profile.notifications },
  });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [savingAccount, setSavingAccount] = useState(false);

  const loadPortal = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
    }
    setLoadError('');
    try {
      const data = await apiRequest<PortalPayload>('/portal');
      setProfile(data.profile);
      setUser(data.profile);
      setProfileForm({
        name: data.profile.name,
        phone: data.profile.phone,
        company: data.profile.company,
        role: data.profile.role,
        address: data.profile.address,
        notifications: { ...data.profile.notifications },
      });
      setOrders(data.shipments);
      setInvoices(data.invoices);
      setTicketList(data.tickets);
      setNotifications(data.notifications);
      setActivity(data.activity);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to connect to the CAA API.');
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [setUser]);

  useEffect(() => {
    void loadPortal();
  }, [loadPortal]);

  const filteredOrders = useMemo(
    () =>
      orders.filter((order) => {
        if (shipmentStatusFilter !== 'All' && order.status !== shipmentStatusFilter) {
          return false;
        }
        return `${order.reference} ${order.recipient} ${order.city} ${order.status}`
          .toLowerCase()
          .includes(query.toLowerCase());
      }),
    [orders, query, shipmentStatusFilter]
  );

  const filteredInvoices = useMemo(
    () =>
      invoices.filter(
        (inv) => invoiceStatusFilter === 'All' || inv.status === invoiceStatusFilter
      ),
    [invoices, invoiceStatusFilter]
  );

  const filteredTickets = useMemo(
    () =>
      ticketList.filter((t) => ticketStatusFilter === 'All' || t.status === ticketStatusFilter),
    [ticketList, ticketStatusFilter]
  );

  const activeDeliveries = orders.filter(
    (order) => order.status !== 'Delivered' && order.status !== 'Cancelled'
  ).length;
  const outstandingInvoices = invoices.filter((invoice) => invoice.status !== 'Paid');
  const outstandingBalance = outstandingInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);
  const unreadNotifications = notifications.filter((n) => !n.isRead).length;
  const featuredOrder =
    orders.find((o) => o.status === 'Out for delivery' || o.status === 'In transit') || orders[0];

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
    []
  );

  const handleBookShipment = async (input: BookingInput) => {
    const data = await apiRequest<{ shipment: Order }>('/shipments', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setNotice(`Shipment ${data.shipment.reference} booked successfully with invoice generated.`);
    await loadPortal(true);
    setSection('Shipments');
  };

  const handleUpdateShipmentNotes = async (id: string, notes: string) => {
    const data = await apiRequest<{ shipment: Order }>(`/shipments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ notes }),
    });
    setOrders((prev) => prev.map((o) => (o.id === id ? data.shipment : o)));
    setSelectedShipment(data.shipment);
    setNotice(`Delivery instructions updated for ${data.shipment.reference}.`);
  };

  const handleCancelShipment = async (id: string) => {
    const data = await apiRequest<{ shipment: Order }>(`/shipments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Cancelled' }),
    });
    setOrders((prev) => prev.map((o) => (o.id === id ? data.shipment : o)));
    setNotice(`Shipment ${data.shipment.reference} has been cancelled.`);
  };

  const handleDownloadInvoice = async (invoice: Invoice) => {
    try {
      await downloadInvoiceReceipt(invoice.id, `${invoice.number}.txt`);
      setNotice(`Downloaded official receipt ${invoice.number}.txt`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to download invoice.');
    }
  };

  const handlePayInvoice = async (id: string, paymentMethod: string) => {
    const data = await apiRequest<{ invoice: Invoice }>(`/invoices/${id}/pay`, {
      method: 'POST',
      body: JSON.stringify({ paymentMethod }),
    });
    setInvoices((prev) => prev.map((inv) => (inv.id === id ? data.invoice : inv)));
    setNotice(`Payment confirmed for ${data.invoice.number} ($${data.invoice.amount.toFixed(2)}).`);
    await loadPortal(true);
  };

  const handleCreateTicket = async (input: SupportInput) => {
    const data = await apiRequest<{ ticket: SupportTicket }>('/tickets', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setTicketList((current) => [data.ticket, ...current]);
    setNotice(`Support request ${data.ticket.reference} submitted successfully.`);
  };

  const handleReplyTicket = async (ticketId: string, message: string) => {
    const data = await apiRequest<{ ticket: SupportTicket }>(`/tickets/${ticketId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
    setTicketList((prev) => prev.map((t) => (t.id === ticketId ? data.ticket : t)));
    setSelectedTicket(data.ticket);
  };

  const handleTicketStatus = async (ticketId: string, status: SupportTicket['status']) => {
    const data = await apiRequest<{ ticket: SupportTicket }>(`/tickets/${ticketId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setTicketList((prev) => prev.map((t) => (t.id === ticketId ? data.ticket : t)));
    setSelectedTicket(data.ticket);
    setNotice(`Ticket ${data.ticket.reference} marked as ${status}.`);
  };

  const handleMarkNotificationRead = async (id: string) => {
    const data = await apiRequest<{ notification: NotificationItem }>(`/notifications/${id}/read`, {
      method: 'PATCH',
    });
    setNotifications((prev) => prev.map((n) => (n.id === id ? data.notification : n)));
  };

  const handleMarkAllRead = async () => {
    const data = await apiRequest<{ notifications: NotificationItem[] }>('/notifications/read-all', {
      method: 'PATCH',
    });
    setNotifications(data.notifications);
  };

  const handleSaveProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingAccount(true);
    try {
      const data = await apiRequest<{ user: UserProfile }>('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(profileForm),
      });
      setProfile(data.user);
      setUser(data.user);
      setNotice('Account profile and notification preferences saved.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingAccount(true);
    try {
      await apiRequest('/auth/password', {
        method: 'PATCH',
        body: JSON.stringify(passwordForm),
      });
      setPasswordForm({ currentPassword: '', newPassword: '' });
      setNotice('Password updated successfully.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSavingAccount(false);
    }
  };

  const nav: Section[] = ['Overview', 'Shipments', 'Invoices', 'Support', 'Account'];
  const navIcons = [<LayoutDashboard />, <Box />, <FileText />, <CircleHelp />, <Settings />];

  return (
    <div className="portal-shell">
      <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <span className="brand-icon">
            <Truck size={21} />
          </span>
          <span>
            CAA<span className="brand-light"> logistics</span>
          </span>
          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
            aria-label="Close menu"
          >
            <X />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {nav.map((item, i) => (
            <button
              key={item}
              className={`nav-item ${section === item ? 'active' : ''}`}
              onClick={() => {
                setSection(item);
                setMobileMenu(false);
              }}
            >
              {navIcons[i]}
              {item}
              {item === 'Support' && (
                <span className="nav-count">
                  {ticketList.filter((t) => t.status !== 'Resolved').length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="secure-note">
            <ShieldCheck size={17} />
            <div>
              <b>SQLite + JWT Secured</b>
              <span>Persistent customer portal</span>
            </div>
          </div>

          <div className="profile-row">
            <button
              type="button"
              className="profile-info-btn"
              onClick={() => {
                setSection('Account');
                setMobileMenu(false);
              }}
            >
              <span className="avatar">{profile.initials}</span>
              <span className="profile-text">
                <b>{profile.name}</b>
                <small>{profile.company}</small>
              </span>
            </button>
            <button
              type="button"
              className="logout-icon-btn"
              aria-label="Sign out"
              title="Sign out"
              onClick={() => void logout()}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {mobileMenu && (
        <button className="scrim" aria-label="Close menu" onClick={() => setMobileMenu(false)} />
      )}

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileMenu(true)}
            aria-label="Open menu"
          >
            <Menu />
          </button>
          <div className="crumb">
            CAA Logistics <span>/</span> {section}
          </div>
          <div className="top-actions">
            <span className="today">{todayFormatted}</span>
            <div style={{ position: 'relative' }}>
              <button
                className="icon-button"
                aria-label="Notifications"
                onClick={() => setShowNotifications((v) => !v)}
              >
                <Bell size={19} />
                {unreadNotifications > 0 && <span className="notif-badge">{unreadNotifications}</span>}
              </button>

              {showNotifications && (
                <div className="notif-popover" role="region" aria-label="Notifications">
                  <div className="notif-head">
                    <b>Notifications ({unreadNotifications} unread)</b>
                    <button type="button" className="text-btn" onClick={() => void handleMarkAllRead()}>
                      <CheckCheck size={13} className="inline-icon" /> Mark all read
                    </button>
                  </div>
                  <div className="notif-list">
                    {notifications.length === 0 ? (
                      <div className="empty" style={{ padding: '18px' }}>
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          type="button"
                          key={n.id}
                          className={`notif-item ${n.isRead ? 'read' : 'unread'}`}
                          onClick={() => void handleMarkNotificationRead(n.id)}
                        >
                          <b>{n.title}</b>
                          <small>{n.message}</small>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="avatar top-avatar"
              aria-label="Account settings"
              onClick={() => setSection('Account')}
              style={{ border: 0 }}
            >
              {profile.initials}
            </button>
          </div>
        </header>

        <section className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">CUSTOMER PORTAL</div>
              <h1>
                {section === 'Overview'
                  ? `Good morning, ${profile.name.split(' ')[0]}`
                  : section === 'Account'
                    ? 'Account & Preferences'
                    : section}
              </h1>
              <p>
                {section === 'Overview'
                  ? 'Here’s what’s happening with your deliveries, billing, and support today.'
                  : section === 'Shipments'
                    ? 'Track deliveries, book new dispatches, and manage driver instructions.'
                    : section === 'Invoices'
                      ? 'View, settle, and download official invoice receipts.'
                      : section === 'Support'
                        ? 'We’re here to help with your shipments, billing, and documentation.'
                        : 'Update your profile, address, notification preferences, and password.'}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {(section === 'Overview' || section === 'Shipments') && (
                <button className="primary-btn" onClick={() => setShowBookModal(true)}>
                  <Plus size={14} className="inline-icon" /> Book shipment
                </button>
              )}
              {section === 'Support' && (
                <button className="primary-btn" onClick={() => setShowSupportModal(true)}>
                  ＋ New request
                </button>
              )}
            </div>
          </div>

          {notice && (
            <div className="notice" role="status">
              <span>{notice}</span>
              <button aria-label="Dismiss notification" onClick={() => setNotice('')}>
                <X size={16} />
              </button>
            </div>
          )}

          {loadError ? (
            <ErrorState message={loadError} onRetry={() => void loadPortal()} />
          ) : loading ? (
            <PageSkeleton rows={4} />
          ) : (
            <>
              {section === 'Overview' && (
                <>
                  <div className="metric-grid">
                    <article className="metric-card">
                      <div className="metric-label">
                        Active deliveries{' '}
                        <span className="metric-icon orange">
                          <Truck />
                        </span>
                      </div>
                      <strong>{activeDeliveries}</strong>
                      <small>In progress or booked</small>
                    </article>
                    <article className="metric-card">
                      <div className="metric-label">
                        Delivered this month{' '}
                        <span className="metric-icon green">
                          <PackageCheck />
                        </span>
                      </div>
                      <strong>{orders.filter((order) => order.status === 'Delivered').length}</strong>
                      <small>Completed deliveries</small>
                    </article>
                    <article className="metric-card">
                      <div className="metric-label">
                        Outstanding balance{' '}
                        <span className="metric-icon blue">
                          <FileText />
                        </span>
                      </div>
                      <strong>
                        ${outstandingBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </strong>
                      <small>Across {outstandingInvoices.length} unpaid invoices</small>
                    </article>
                    <article className="metric-card">
                      <div className="metric-label">
                        Open support requests{' '}
                        <span className="metric-icon purple">
                          <CircleHelp />
                        </span>
                      </div>
                      <strong>{ticketList.filter((t) => t.status !== 'Resolved').length}</strong>
                      <small>Active support tickets</small>
                    </article>
                  </div>

                  <div className="overview-split">
                    <div className="panel" style={{ marginBottom: 0 }}>
                      <div className="panel-heading">
                        <div>
                          <h2>Weekly delivery volume</h2>
                          <p>Completed vs. booked dispatches over the last 7 days</p>
                        </div>
                      </div>
                      <div style={{ width: '100%', height: 220, padding: '16px 14px 8px 0' }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={activity}>
                            <defs>
                              <linearGradient id="caaOrange" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#ef7840" stopOpacity={0.32} />
                                <stop offset="95%" stopColor="#ef7840" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#eff0f1" />
                            <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#78828b' }} />
                            <YAxis tick={{ fontSize: 11, fill: '#78828b' }} />
                            <Tooltip />
                            <Area
                              type="monotone"
                              dataKey="delivered"
                              stroke="#ef7840"
                              strokeWidth={2.5}
                              fill="url(#caaOrange)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {featuredOrder && (
                      <div className="panel" style={{ marginBottom: 0 }}>
                        <div className="panel-heading">
                          <div>
                            <h2>Featured active shipment</h2>
                            <p>{featuredOrder.reference}</p>
                          </div>
                          <StatusBadge status={featuredOrder.status} />
                        </div>
                        <div style={{ padding: '18px 20px' }}>
                          <div style={{ fontWeight: 700, fontSize: '14px', color: '#19232c' }}>
                            {featuredOrder.recipient}
                          </div>
                          <div style={{ fontSize: '12px', color: '#78828b', marginTop: '3px' }}>
                            {featuredOrder.address}, {featuredOrder.city}
                          </div>
                          <div className="progress-wrap" style={{ marginTop: '14px' }}>
                            <div className="progress-label">
                              <span>{featuredOrder.eta}</span>
                              <b>{featuredOrder.progress}%</b>
                            </div>
                            <div className="progress-track">
                              <div
                                className="progress-fill"
                                style={{ width: `${featuredOrder.progress}%` }}
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            className="secondary-btn"
                            style={{ marginTop: '14px', width: '100%' }}
                            onClick={() => setSelectedShipment(featuredOrder)}
                          >
                            Open live timeline &rarr;
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="panel" style={{ marginTop: '16px' }}>
                    <div className="panel-heading">
                      <div>
                        <h2>Recent shipments</h2>
                        <p>Your latest delivery activity</p>
                      </div>
                      <button className="text-btn" onClick={() => setSection('Shipments')}>
                        View all shipments &rarr;
                      </button>
                    </div>
                    <ShipmentTable list={orders.slice(0, 4)} onDetails={setSelectedShipment} />
                  </div>

                  <div className="panel invoice-panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Outstanding invoices</h2>
                        <p>Invoices that need your attention</p>
                      </div>
                      <button className="text-btn" onClick={() => setSection('Invoices')}>
                        All invoices &rarr;
                      </button>
                    </div>
                    <InvoiceTable
                      list={outstandingInvoices.slice(0, 3)}
                      onDownload={(inv) => void handleDownloadInvoice(inv)}
                      onSelect={setSelectedInvoice}
                    />
                  </div>
                </>
              )}

              {section === 'Shipments' && (
                <div className="panel">
                  <div className="panel-heading" style={{ flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <h2>All shipments</h2>
                      <p>Search by tracking number, recipient, city, or status</p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <label className="search">
                        <Search size={17} />
                        <input
                          aria-label="Search shipments"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder="Search shipments"
                        />
                      </label>
                    </div>
                  </div>
                  <div className="filter-pills">
                    {['All', 'Out for delivery', 'In transit', 'Booked', 'Delayed', 'Delivered', 'Cancelled'].map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          className={`filter-pill ${shipmentStatusFilter === st ? 'active' : ''}`}
                          onClick={() => setShipmentStatusFilter(st)}
                        >
                          {st}
                        </button>
                      )
                    )}
                  </div>
                  <ShipmentTable list={filteredOrders} onDetails={setSelectedShipment} />
                  {filteredOrders.length === 0 && (
                    <div className="empty">
                      No shipments match your filter. Try clearing search or booking a new shipment.
                    </div>
                  )}
                </div>
              )}

              {section === 'Invoices' && (
                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>All invoices</h2>
                      <p>Download official receipts or settle outstanding balances online</p>
                    </div>
                    <div style={{ fontSize: '12px', color: '#49545d' }}>
                      Outstanding:{' '}
                      <b>
                        ${outstandingBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </b>
                    </div>
                  </div>
                  <div className="filter-pills">
                    {['All', 'Due', 'Overdue', 'Paid'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        className={`filter-pill ${invoiceStatusFilter === st ? 'active' : ''}`}
                        onClick={() => setInvoiceStatusFilter(st)}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <InvoiceTable
                    list={filteredInvoices}
                    onDownload={(inv) => void handleDownloadInvoice(inv)}
                    onSelect={setSelectedInvoice}
                  />
                  {filteredInvoices.length === 0 && (
                    <div className="empty">No invoices match this filter.</div>
                  )}
                </div>
              )}

              {section === 'Support' && (
                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Your requests</h2>
                      <p>Click any request to read the full conversation or post a reply</p>
                    </div>
                  </div>
                  <div className="filter-pills">
                    {['All', 'Open', 'Waiting on you', 'Resolved'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        className={`filter-pill ${ticketStatusFilter === st ? 'active' : ''}`}
                        onClick={() => setTicketStatusFilter(st)}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  {filteredTickets.length ? (
                    <div className="ticket-list">
                      {filteredTickets.map((t) => (
                        <button
                          type="button"
                          className="ticket ticket-clickable"
                          key={t.id}
                          onClick={() => setSelectedTicket(t)}
                        >
                          <span className="ticket-icon">
                            <CircleHelp />
                          </span>
                          <div className="ticket-info">
                            <b>{t.subject}</b>
                            <small>
                              {t.reference} &middot; {t.category} &middot; {t.priority} &middot;{' '}
                              {t.updatedAt}
                            </small>
                          </div>
                          <StatusBadge status={t.status} />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="empty">No support requests match this status.</div>
                  )}
                </div>
              )}

              {section === 'Account' && (
                <div className="overview-split">
                  <div className="panel" style={{ marginBottom: 0 }}>
                    <div className="panel-heading">
                      <div>
                        <h2>Profile &amp; notification preferences</h2>
                        <p>Keep your Atlas &amp; Co. contact and alert settings current</p>
                      </div>
                    </div>
                    <form onSubmit={handleSaveProfile} className="account-form">
                      <div className="modal-grid-2">
                        <label>
                          Full name
                          <input
                            required
                            value={profileForm.name}
                            onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                          />
                        </label>
                        <label>
                          Phone number
                          <input
                            value={profileForm.phone}
                            onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                          />
                        </label>
                        <label>
                          Company
                          <input
                            value={profileForm.company}
                            onChange={(e) => setProfileForm({ ...profileForm, company: e.target.value })}
                          />
                        </label>
                        <label>
                          Role / Title
                          <input
                            value={profileForm.role}
                            onChange={(e) => setProfileForm({ ...profileForm, role: e.target.value })}
                          />
                        </label>
                      </div>
                      <label>
                        Default pickup / billing address
                        <input
                          value={profileForm.address}
                          onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                        />
                      </label>

                      <div className="pref-group">
                        <label className="check-row">
                          <input
                            type="checkbox"
                            checked={profileForm.notifications.deliveryUpdates}
                            onChange={(e) =>
                              setProfileForm({
                                ...profileForm,
                                notifications: {
                                  ...profileForm.notifications,
                                  deliveryUpdates: e.target.checked,
                                },
                              })
                            }
                          />
                          <span>Receive live delivery &amp; ETA updates</span>
                        </label>
                        <label className="check-row">
                          <input
                            type="checkbox"
                            checked={profileForm.notifications.invoiceAlerts}
                            onChange={(e) =>
                              setProfileForm({
                                ...profileForm,
                                notifications: {
                                  ...profileForm.notifications,
                                  invoiceAlerts: e.target.checked,
                                },
                              })
                            }
                          />
                          <span>Receive invoice &amp; billing reminders</span>
                        </label>
                        <label className="check-row">
                          <input
                            type="checkbox"
                            checked={profileForm.notifications.serviceNews}
                            onChange={(e) =>
                              setProfileForm({
                                ...profileForm,
                                notifications: {
                                  ...profileForm.notifications,
                                  serviceNews: e.target.checked,
                                },
                              })
                            }
                          />
                          <span>Receive CAA Logistics service announcements</span>
                        </label>
                      </div>

                      <button type="submit" className="primary-btn" disabled={savingAccount}>
                        Save preferences
                      </button>
                    </form>
                  </div>

                  <div className="panel" style={{ marginBottom: 0 }}>
                    <div className="panel-heading">
                      <div>
                        <h2>Security &amp; password</h2>
                        <p>Update your portal password ({profile.email})</p>
                      </div>
                    </div>
                    <form onSubmit={handleChangePassword} className="account-form">
                      <label>
                        Current password
                        <input
                          type="password"
                          required
                          value={passwordForm.currentPassword}
                          onChange={(e) =>
                            setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                          }
                        />
                      </label>
                      <label>
                        New password (minimum 8 characters)
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={passwordForm.newPassword}
                          onChange={(e) =>
                            setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                          }
                        />
                      </label>
                      <button type="submit" className="secondary-btn" disabled={savingAccount}>
                        Update password
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </>
          )}

          <footer>
            &copy; 2026 CAA Logistics{' '}
            <span>
              Need help?{' '}
              <button
                onClick={() => {
                  setSection('Support');
                  setShowSupportModal(true);
                }}
              >
                Contact support
              </button>
            </span>
          </footer>
        </section>
      </main>

      {showBookModal && (
        <BookShipmentModal
          onClose={() => setShowBookModal(false)}
          onSubmit={handleBookShipment}
        />
      )}

      {selectedShipment && (
        <ShipmentDetailModal
          shipment={selectedShipment}
          onClose={() => setSelectedShipment(null)}
          onUpdateNotes={handleUpdateShipmentNotes}
          onCancelShipment={handleCancelShipment}
        />
      )}

      {selectedInvoice && (
        <InvoiceDetailModal
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
          onPay={handlePayInvoice}
          onDownload={handleDownloadInvoice}
        />
      )}

      {showSupportModal && (
        <SupportRequestModal
          orders={orders}
          onClose={() => setShowSupportModal(false)}
          onSubmit={handleCreateTicket}
        />
      )}

      {selectedTicket && (
        <TicketThreadModal
          ticket={selectedTicket}
          onClose={() => setSelectedTicket(null)}
          onReply={handleReplyTicket}
          onStatusChange={handleTicketStatus}
        />
      )}
    </div>
  );
}

function ShipmentTable({
  list,
  onDetails,
}: {
  list: Order[];
  onDetails: (order: Order) => void;
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>TRACKING ID</th>
            <th>RECIPIENT</th>
            <th>STATUS</th>
            <th>DELIVERY DATE</th>
            <th>EST. ARRIVAL</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {list.map((o) => (
            <tr key={o.id}>
              <td>
                <b className="tracking">{o.reference}</b>
                <small className="subtext">{o.service}</small>
              </td>
              <td>
                <span className="recipient">{o.recipient}</span>
                <small className="subtext">{o.city}</small>
              </td>
              <td>
                <StatusBadge status={o.status} />
              </td>
              <td>{o.date}</td>
              <td>
                <Clock3 size={14} className="inline-icon" />
                {o.eta}
              </td>
              <td>
                <button className="row-btn" onClick={() => onDetails(o)}>
                  Details
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InvoiceTable({
  list,
  onDownload,
  onSelect,
}: {
  list: Invoice[];
  onDownload: (invoice: Invoice) => void;
  onSelect: (invoice: Invoice) => void;
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>INVOICE</th>
            <th>ISSUE DATE</th>
            <th>DUE DATE</th>
            <th>AMOUNT</th>
            <th>STATUS</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {list.map((x) => (
            <tr key={x.id}>
              <td>
                <b className="tracking">{x.number}</b>
                <small className="subtext">{x.orderReference}</small>
              </td>
              <td>{x.issueDate}</td>
              <td>{x.dueDate}</td>
              <td>
                <b>${x.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</b>
              </td>
              <td>
                <StatusBadge status={x.status} />
              </td>
              <td>
                <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                  {x.status !== 'Paid' && (
                    <button
                      className="row-btn row-btn-accent"
                      aria-label={`Pay ${x.number}`}
                      onClick={() => onSelect(x)}
                    >
                      <CreditCard size={14} /> Pay
                    </button>
                  )}
                  <button
                    className="row-btn"
                    aria-label={`Download ${x.number}`}
                    onClick={() => onDownload(x)}
                  >
                    <ArrowDownToLine size={14} /> Download
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
