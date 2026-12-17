# CAA Logistics — Full-Stack Customer Portal

A complete, persistent full-stack customer portal for **CAA Logistics**, featuring a React + TypeScript + Vite frontend, an Express.js REST API backend, a relational SQLite database (`node:sqlite`), JWT + bcrypt authentication, and automated backend + Playwright browser end-to-end tests.

---

## Folder Structure

```text
Internship Project - CAA Logistics/
│
├── frontend/
│   ├── src/
│   │   ├── api/                 # Authorized fetch client & receipt download helper
│   │   ├── components/
│   │   │   ├── modals/          # Book Shipment, Shipment Timeline, Invoice Pay, Support & Thread modals
│   │   │   ├── shared/          # Logo, StatusBadge, PageHeader, Loading/Error states
│   │   │   └── ui/              # Radix + Tailwind UI primitives
│   │   ├── context/             # AuthContext (JWT session, login, register, demo login, logout)
│   │   ├── lib/                 # Error classes and class-name helpers
│   │   ├── pages/               # AuthPage & Home portal (Overview, Shipments, Invoices, Support, Account)
│   │   ├── types/               # TypeScript models
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── public/                  # Static assets & favicon.svg
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── config/                  # env.js, database.js (SQLite + transactions), seed.js
│   ├── controllers/             # Auth, Portal, Shipments, Invoices, Tickets, Notifications
│   ├── database/                # schema.sql & runtime SQLite database (.db gitignored)
│   ├── middleware/              # JWT auth, Zod validation, 404 & centralized error handler
│   ├── models/                  # User, Shipment, Invoice, Ticket, Notification SQLite models
│   ├── routes/                  # Express REST API routes (/api/*)
│   ├── tests/                   # Automated Node + Supertest integration suite
│   ├── utils/                   # AppError, apiResponse, jwt, password
│   ├── validators/              # Zod request schemas
│   ├── .env.example
│   ├── server.js
│   └── package.json
│
├── e2e/                         # Playwright browser E2E suite & config
├── scripts/dev.js               # Concurrent backend + frontend launcher
├── package.json                 # Root workspace scripts
└── README.md
```

---

## Key Features (Zero Loose Ends)

1. **Real Authentication & Account Settings**
   - Sign in, register a new isolated customer account, or use the **1-click Demo Login** (`olivia@atlasandco.com` / `Demo@12345`).
   - Edit profile details, delivery address, notification preferences, and password in **Account**, plus working **Sign out**.
2. **Shipments & Live Timeline**
   - Search shipments and filter by status (`All`, `Out for delivery`, `In transit`, `Booked`, `Delayed`, `Delivered`, `Cancelled`).
   - **Book Shipment** modal calculates rates dynamically and atomically creates the shipment, tracking timeline, billing invoice, and notification.
   - **Details** modal shows full tracking timeline, driver/package metrics, editable delivery instructions, and booking cancellation for `Booked` dispatches.
3. **Invoices & Online Settlement**
   - Filter by status (`All`, `Due`, `Overdue`, `Paid`), inspect statement details, pay invoices online (`POST /api/invoices/:id/pay`), and download server-generated receipts (`GET /api/invoices/:id/download`).
4. **Persistent Support Desk & Conversation Threads**
   - Create categorized, prioritized tickets linked to specific shipments.
   - Click any ticket to inspect full message history, post follow-up replies, and mark tickets Resolved or Reopened.
5. **Live Notifications & Weekly Analytics**
   - Unread notification bell popover backed by the `notifications` table with read/mark-all-read persistence.
   - Interactive Recharts **Weekly delivery volume** chart on Overview.

---

## Prerequisites

- **Node.js `v22.5+` or `v26+`** (uses built-in `node:sqlite` — no external database daemon required)
- **npm**

---

## Quick Start

### 1. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment
```bash
cd backend
cp .env.example .env
```

### 3. Seed the Database (Optional — auto-seeds on first server start)
```bash
npm run seed
```

### 4. Run Backend & Frontend Together
From the project root:
```bash
npm run dev
```
- **Frontend**: `http://127.0.0.1:3000`
- **Backend API**: `http://127.0.0.1:4000/api/health`

*(Demo Credentials: `olivia@atlasandco.com` / `Demo@12345`)*

---

## Testing

### Backend API & SQLite Integration Tests
```bash
npm run test:backend
```

### Frontend Type-Check & Production Build
```bash
npm run build
```

### End-to-End Browser Tests (Playwright)
```bash
npm run test:e2e
```
