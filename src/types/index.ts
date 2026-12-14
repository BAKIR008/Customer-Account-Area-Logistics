export type OrderStatus =
  | 'Out for delivery'
  | 'In transit'
  | 'Delivered'
  | 'Booked'
  | 'Delayed'

export type InvoiceStatus = 'Paid' | 'Due' | 'Overdue'

export interface TimelineEvent {
  label: string
  location: string
  time: string
  complete: boolean
  current?: boolean
}

export interface Order {
  id: string
  reference: string
  recipient: string
  address: string
  city: string
  status: OrderStatus
  service: string
  date: string
  eta: string
  progress: number
  packages: number
  weight: string
  price: number
  driver?: string
  timeline: TimelineEvent[]
}

export interface Invoice {
  id: string
  number: string
  issueDate: string
  dueDate: string
  amount: number
  status: InvoiceStatus
  orderReference: string
}

export interface UserProfile {
  id: string
  name: string
  email: string
  phone: string
  company: string
  role: string
  address: string
  initials: string
  notifications: {
    deliveryUpdates: boolean
    invoiceAlerts: boolean
    serviceNews: boolean
  }
}

export interface SupportTicket {
  id: string
  reference: string
  subject: string
  category: string
  status: 'Open' | 'Waiting on you' | 'Resolved'
  updatedAt: string
  orderReference?: string
  priority: 'Normal' | 'High' | 'Urgent'
  description: string
}

export interface BookingInput {
  recipient: string
  email: string
  address: string
  city: string
  service: string
  packages: number
  weight: string
  notes?: string
}

export interface SupportInput {
  category: string
  orderReference?: string
  subject: string
  description: string
  priority: 'Normal' | 'High' | 'Urgent'
}

export interface DashboardData {
  activeDeliveries: number
  deliveredThisMonth: number
  outstandingBalance: number
  openTickets: number
  featuredOrder: Order
  recentOrders: Order[]
  activity: { day: string; delivered: number }[]
}
