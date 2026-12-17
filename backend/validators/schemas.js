const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email address is required').max(255),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  company: z.string().trim().max(120).optional().default('Customer Account'),
  phone: z.string().trim().max(40).optional().default(''),
  address: z.string().trim().max(255).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().max(40).optional(),
    company: z.string().trim().max(120).optional(),
    role: z.string().trim().max(80).optional(),
    address: z.string().trim().max(255).optional(),
    notifications: z
      .object({
        deliveryUpdates: z.boolean().optional(),
        invoiceAlerts: z.boolean().optional(),
        serviceNews: z.boolean().optional(),
      })
      .optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'At least one profile field is required' });

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(100),
});

const createShipmentSchema = z.object({
  recipient: z.string().trim().min(2, 'Recipient name is required').max(120),
  recipientEmail: z
    .string()
    .trim()
    .email('Invalid recipient email')
    .max(255)
    .optional()
    .or(z.literal('')),
  address: z.string().trim().min(4, 'Delivery street address is required').max(255),
  city: z.string().trim().min(2, 'City/state/ZIP is required').max(120),
  service: z.enum(['Same day', 'Express', 'Scheduled', 'Standard']),
  packages: z.coerce.number().int().min(1, 'At least 1 package required').max(100),
  weight: z.string().trim().min(1, 'Package weight is required').max(40),
  notes: z.string().trim().max(500).optional().default(''),
});

const updateShipmentSchema = z
  .object({
    notes: z.string().trim().max(500).optional(),
    status: z.enum(['Cancelled']).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Nothing to update' });

const payInvoiceSchema = z.object({
  paymentMethod: z.string().trim().min(3).max(80).optional().default('Corporate Card •••• 4242'),
});

const createTicketSchema = z.object({
  subject: z.string().trim().min(4, 'Subject must be at least 4 characters').max(160),
  description: z.string().trim().min(10, 'Message must be at least 10 characters').max(4000),
  category: z.enum(['Delivery issue', 'Billing', 'Documentation', 'General']).default('General'),
  priority: z.enum(['Normal', 'High', 'Urgent']).default('Normal'),
  orderReference: z.string().trim().max(40).optional().nullable(),
});

const replyTicketSchema = z.object({
  message: z.string().trim().min(2, 'Reply cannot be empty').max(4000),
});

const updateTicketStatusSchema = z.object({
  status: z.enum(['Open', 'Waiting on you', 'Resolved']),
});

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  createShipmentSchema,
  updateShipmentSchema,
  payInvoiceSchema,
  createTicketSchema,
  replyTicketSchema,
  updateTicketStatusSchema,
};
