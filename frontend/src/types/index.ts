export type OrderStatus =
  | 'Out for delivery'
  | 'In transit'
  | 'Delivered'
  | 'Booked'
  | 'Delayed'
  | 'Cancelled';

export type InvoiceStatus = 'Paid' | 'Due' | 'Overdue';

export interface TimelineEvent {
  label: string;
  location: string;
  time: string;
  complete: boolean;
  current?: boolean;
}

export interface Order {
  id: string;
  reference: string;
  recipient: string;
  recipientEmail?: string;
  address: string;
  city: string;
  status: OrderStatus;
  service: 'Same day' | 'Express' | 'Scheduled' | 'Standard';
  date: string;
  eta: string;
  progress: number;
  packages: number;
  weight: string;
  price: number;
  driver?: string;
  notes?: string;
  timeline: TimelineEvent[];
}

export interface Invoice {
  id: string;
  number: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  status: InvoiceStatus;
  orderReference: string;
  paidAt?: string;
  paymentMethod?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  role: string;
  address: string;
  initials: string;
  notifications: {
    deliveryUpdates: boolean;
    invoiceAlerts: boolean;
    serviceNews: boolean;
  };
}

export interface TicketMessage {
  id: string;
  senderName: string;
  senderType: 'customer' | 'support';
  message: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  reference: string;
  subject: string;
  category: 'Delivery issue' | 'Billing' | 'Documentation' | 'General';
  status: 'Open' | 'Waiting on you' | 'Resolved';
  updatedAt: string;
  orderReference?: string;
  priority: 'Normal' | 'High' | 'Urgent';
  description: string;
  messages?: TicketMessage[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'delivery' | 'invoice' | 'support' | 'system';
  isRead: boolean;
  createdAt: string;
}

export interface ActivityPoint {
  day: string;
  delivered: number;
  booked: number;
}

export interface PortalPayload {
  profile: UserProfile;
  shipments: Order[];
  invoices: Invoice[];
  tickets: SupportTicket[];
  notifications: NotificationItem[];
  activity: ActivityPoint[];
}

export interface BookingInput {
  recipient: string;
  recipientEmail?: string;
  address: string;
  city: string;
  service: 'Same day' | 'Express' | 'Scheduled' | 'Standard';
  packages: number;
  weight: string;
  notes?: string;
}

export interface SupportInput {
  category: 'Delivery issue' | 'Billing' | 'Documentation' | 'General';
  orderReference?: string;
  subject: string;
  description: string;
  priority: 'Normal' | 'High' | 'Urgent';
}
