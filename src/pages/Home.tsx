import { useEffect, useMemo, useState } from 'react'
import { ArrowDownToLine, Bell, Box, CircleHelp, Clock3, FileText, LayoutDashboard, LogOut, Menu, PackageCheck, Search, Send, ShieldCheck, Truck, X } from 'lucide-react'
import type { Invoice, Order, SupportTicket, UserProfile } from '@/types'

type Section = 'Overview' | 'Shipments' | 'Invoices' | 'Support'

export default function Home() {
  const [profile, setProfile] = useState<UserProfile>({ id:'', name:'CAA Customer', email:'', phone:'', company:'Customer', role:'Customer', address:'', initials:'CAA', notifications:{deliveryUpdates:false,invoiceAlerts:false,serviceNews:false} })
  const [orders, setOrders] = useState<Order[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [section, setSection] = useState<Section>('Overview')
  const [query, setQuery] = useState('')
  const [showSupport, setShowSupport] = useState(false)
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [notice, setNotice] = useState('')
  const [ticketList, setTicketList] = useState<SupportTicket[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)
  const loadPortal = async () => {
    setLoading(true); setLoadError('')
    try {
      const response = await fetch('/api/portal')
      if (!response.ok) throw new Error(`Portal data could not be loaded (${response.status}).`)
      const data = await response.json()
      setProfile(data.profile); setOrders(data.shipments); setInvoices(data.invoices); setTicketList(data.tickets)
    } catch (error) { setLoadError(error instanceof Error ? error.message : 'Unable to connect to the CAA API.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void loadPortal() }, [])
  const filteredOrders = useMemo(() => orders.filter(order => `${order.reference} ${order.recipient} ${order.status}`.toLowerCase().includes(query.toLowerCase())), [orders, query])
  const activeDeliveries = orders.filter(order => order.status !== 'Delivered').length
  const outstandingInvoices = invoices.filter(invoice => invoice.status !== 'Paid')
  const outstandingBalance = outstandingInvoices.reduce((sum, invoice) => sum + invoice.amount, 0)
  const downloadInvoice = (invoice: typeof invoices[number]) => {
    const content = `CAA LOGISTICS\nInvoice ${invoice.number}\nIssue date: ${invoice.issueDate}\nDue date: ${invoice.dueDate}\nOrder: ${invoice.orderReference}\nAmount: $${invoice.amount.toFixed(2)}\nStatus: ${invoice.status}`
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }))
    const link = document.createElement('a'); link.href = url; link.download = `${invoice.number}.txt`; link.click(); URL.revokeObjectURL(url)
  }
  const createTicket = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    try {
      const response = await fetch('/api/tickets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subject, description, category: 'General', priority: 'Normal' }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Support request could not be submitted.')
      setTicketList(current => [result, ...current]); setShowSupport(false); setSubject(''); setDescription(''); setNotice(`Support request ${result.reference} submitted successfully.`)
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to submit support request.') }
  }
  const nav: Section[] = ['Overview', 'Shipments', 'Invoices', 'Support']
  return <div className="portal-shell">
    <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}><div className="brand"><span className="brand-icon"><Truck size={21}/></span><span>CAA<span className="brand-light"> logistics</span></span><button className="mobile-close" onClick={() => setMobileMenu(false)} aria-label="Close menu"><X/></button></div><div className="workspace-label">WORKSPACE</div><nav aria-label="Main navigation">{nav.map((item, i) => <button key={item} className={`nav-item ${section === item ? 'active' : ''}`} onClick={() => { setSection(item); setMobileMenu(false) }}>{[<LayoutDashboard/>,<Box/>,<FileText/>,<CircleHelp/>][i]}{item}{item === 'Support' && <span className="nav-count">{ticketList.filter(t => t.status !== 'Resolved').length}</span>}</button>)}</nav><div className="sidebar-bottom"><div className="secure-note"><ShieldCheck size={17}/><div><b>Secure portal</b><span>Your data is encrypted</span></div></div><button className="profile"><span className="avatar">{profile.initials}</span><span className="profile-text"><b>{profile.name}</b><small>{profile.company}</small></span><LogOut size={16}/></button></div></aside>
    {mobileMenu && <button className="scrim" aria-label="Close menu" onClick={() => setMobileMenu(false)}/>}
    <main className="main-area"><header className="topbar"><button className="mobile-menu" onClick={() => setMobileMenu(true)} aria-label="Open menu"><Menu/></button><div className="crumb">CAA Logistics <span>/</span> {section}</div><div className="top-actions"><span className="today">Monday, December 14, 2026</span><button className="icon-button" aria-label="Notifications" onClick={() => setNotice('You’re all caught up on notifications.')}><Bell size={19}/><i/></button><span className="avatar top-avatar">OM</span></div></header>
    <section className="content"><div className="page-heading"><div><div className="eyebrow">CUSTOMER PORTAL</div><h1>{section === 'Overview' ? `Good morning, ${profile.name.split(' ')[0]}` : section}</h1><p>{section === 'Overview' ? 'Here’s what’s happening with your deliveries today.' : section === 'Shipments' ? 'Track and manage all of your deliveries.' : section === 'Invoices' ? 'View, manage, and download your invoices.' : 'We’re here to help with your shipments and account.'}</p></div>{section === 'Support' ? <button className="primary-btn" onClick={() => setShowSupport(true)}>＋ New request</button> : null}</div>
    {loadError && <div className="notice" role="alert">{loadError}<button className="text-btn" onClick={() => void loadPortal()}>Retry</button></div>}
    {notice && <div className="notice" role="status">{notice}<button aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={16}/></button></div>}
    {loading && <div className="panel" role="status">Connecting to CAA services…</div>}
    {section === 'Overview' && <><div className="metric-grid"><article className="metric-card"><div className="metric-label">Active deliveries <span className="metric-icon orange"><Truck/></span></div><strong>{activeDeliveries}</strong><small>Current shipments</small></article><article className="metric-card"><div className="metric-label">Delivered this month <span className="metric-icon green"><PackageCheck/></span></div><strong>{orders.filter(order => order.status === 'Delivered').length}</strong><small>From shipment records</small></article><article className="metric-card"><div className="metric-label">Outstanding balance <span className="metric-icon blue"><FileText/></span></div><strong>${outstandingBalance.toLocaleString('en-US',{minimumFractionDigits:2})}</strong><small>Across {outstandingInvoices.length} invoices</small></article><article className="metric-card"><div className="metric-label">Open support requests <span className="metric-icon purple"><CircleHelp/></span></div><strong>{ticketList.filter(t => t.status !== 'Resolved').length}</strong><small>Persistent support tickets</small></article></div><div className="panel"><div className="panel-heading"><div><h2>Recent shipments</h2><p>Your latest delivery activity</p></div><button className="text-btn" onClick={() => setSection('Shipments')}>View all shipments →</button></div><ShipmentTable list={orders.slice(0, 4)} onTrack={setNotice}/></div><div className="panel invoice-panel"><div className="panel-heading"><div><h2>Outstanding invoices</h2><p>Invoices that need your attention</p></div><button className="text-btn" onClick={() => setSection('Invoices')}>All invoices →</button></div><InvoiceTable onDownload={downloadInvoice} list={outstandingInvoices.slice(0, 2)}/></div></>}
    {section === 'Shipments' && <div className="panel"><div className="panel-heading"><div><h2>All shipments</h2><p>Search by tracking number, recipient, or status</p></div><label className="search"><Search size={17}/><input aria-label="Search shipments" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search shipments"/></label></div><ShipmentTable list={filteredOrders} onTrack={setNotice}/>{filteredOrders.length === 0 && <div className="empty">No shipments match “{query}”. Try a different search.</div>}</div>}
    {section === 'Invoices' && <div className="panel"><div className="panel-heading"><div><h2>All invoices</h2><p>Download invoice details for your records</p></div></div><InvoiceTable onDownload={downloadInvoice} list={invoices}/></div>}
    {section === 'Support' && <div className="panel"><div className="panel-heading"><div><h2>Your requests</h2><p>Track conversations with our support team</p></div></div>{ticketList.length ? <div className="ticket-list">{ticketList.map(t => <article className="ticket" key={t.id}><span className="ticket-icon"><CircleHelp/></span><div className="ticket-info"><b>{t.subject}</b><small>{t.reference} · {t.updatedAt}</small></div><span className={`status ${t.status === 'Resolved' ? 'paid' : 'due'}`}>{t.status}</span></article>)}</div> : <div className="empty">No support requests yet.</div>}</div>}
    <footer>© 2026 CAA Logistics <span>Need help? <button onClick={() => { setSection('Support'); setShowSupport(true) }}>Contact support</button></span></footer></section></main>
    {showSupport && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setShowSupport(false) }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="modal-close" aria-label="Close" onClick={() => setShowSupport(false)}><X/></button><span className="modal-symbol"><Send/></span><h2 id="modal-title">Contact support</h2><p>Tell us how we can help. Our team usually replies within 2 hours.</p><form onSubmit={createTicket}><label>Subject<input required minLength={4} value={subject} onChange={e => setSubject(e.target.value)} placeholder="What do you need help with?"/></label><label>Message<textarea required minLength={10} value={description} onChange={e => setDescription(e.target.value)} placeholder="Share a few details…" rows={4}/></label><div className="modal-actions"><button type="button" className="secondary-btn" onClick={() => setShowSupport(false)}>Cancel</button><button type="submit" className="primary-btn">Submit request</button></div></form></section></div>}
  </div>
}

function ShipmentTable({ list, onTrack }: { list: Order[]; onTrack: (message: string) => void }) { return <div className="table-wrap"><table><thead><tr><th>TRACKING ID</th><th>RECIPIENT</th><th>STATUS</th><th>DELIVERY DATE</th><th>EST. ARRIVAL</th><th/></tr></thead><tbody>{list.map(o => <tr key={o.id}><td><b className="tracking">{o.reference}</b></td><td><span className="recipient">{o.recipient}</span><small className="subtext">{o.city}</small></td><td><span className={`status ${o.status === 'Delivered' ? 'paid' : o.status === 'Delayed' ? 'overdue' : 'inprogress'}`}><i/>{o.status}</span></td><td>{o.date}</td><td><Clock3 size={14} className="inline-icon"/>{o.eta}</td><td><button className="row-btn" onClick={() => onTrack(`${o.reference}: ${o.status} · ${o.eta}`)}>Details</button></td></tr>)}</tbody></table></div> }
function InvoiceTable({ list, onDownload }: { list: Invoice[]; onDownload: (invoice: Invoice) => void }) { return <div className="table-wrap"><table><thead><tr><th>INVOICE</th><th>ISSUE DATE</th><th>DUE DATE</th><th>AMOUNT</th><th>STATUS</th><th/></tr></thead><tbody>{list.map(x => <tr key={x.id}><td><b className="tracking">{x.number}</b><small className="subtext">{x.orderReference}</small></td><td>{x.issueDate}</td><td>{x.dueDate}</td><td><b>${x.amount.toLocaleString('en-US',{minimumFractionDigits:2})}</b></td><td><span className={`status ${x.status === 'Paid' ? 'paid' : x.status === 'Overdue' ? 'overdue' : 'due'}`}>{x.status}</span></td><td><button className="row-btn" aria-label={`Download ${x.number}`} onClick={() => onDownload(x)}><ArrowDownToLine size={15}/> Download</button></td></tr>)}</tbody></table></div> }
