# CAA Logistics — Full-Stack Customer Portal

A complete, persistent full-stack customer portal for **CAA Logistics**, featuring a React + TypeScript + Vite frontend, an Express.js REST API backend ready for **Vercel**, and a libSQL / **Turso** database (`@libsql/client`) that works seamlessly with both local SQLite (development/testing) and remote Turso (production).

---

## Folder Structure

```text
Internship Project - CAA Logistics/
│
├── frontend/
│   ├── src/
│   │   ├── api/                 # Env-driven API client (VITE_API_URL) & receipt download
│   │   ├── components/
│   │   │   ├── modals/          # Book Shipment, Shipment Timeline, Invoice Pay, Support & Thread modals
│   │   │   ├── shared/          # Logo, StatusBadge, PageHeader, Loading/Error states
│   │   │   └── ui/              # Radix + Tailwind UI primitives
│   │   ├── context/             # AuthContext & auth-context
│   │   ├── hooks/               # use-auth, use-async-data, use-mobile
│   │   ├── lib/                 # Error classes & helpers
│   │   ├── pages/               # AuthPage & Home portal (Overview, Shipments, Invoices, Support, Account)
│   │   ├── types/               # TypeScript interfaces
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── public/                  # Static assets & favicon.svg
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json              # SPA route fallback for Vercel
│   └── vite.config.js
│
├── backend/
│   ├── api/
│   │   └── index.js             # Vercel serverless Express entrypoint
│   ├── config/                  # env.js, database.js (@libsql/client), seed.js
│   ├── controllers/             # Auth, Portal, Shipments, Invoices, Tickets, Notifications
│   ├── database/                # schema.sql, local SQLite dev DB, & backups/ (gitignored)
│   ├── middleware/              # JWT auth, Zod validation, 404 & centralized error handler
│   ├── models/                  # Async User, Shipment, Invoice, Ticket, Notification models
│   ├── routes/                  # Express REST API routes (/api/*)
│   ├── scripts/
│   │   └── migrate-to-turso.js  # Safe backup, schema push, data transfer & count verification
│   ├── tests/                   # Automated Node + Supertest integration suite
│   ├── utils/                   # AppError, apiResponse, jwt, password
│   ├── validators/              # Zod request schemas
│   ├── .env.example
│   ├── server.js                # Express app + cold-start init + local server
│   ├── vercel.json              # Vercel rewrites to /api
│   └── package.json
│
├── e2e/                         # Playwright browser E2E suite & config
├── scripts/dev.js               # Concurrent backend + frontend launcher
├── package.json                 # Root workspace scripts
└── README.md
```

---

## Key Features

1. **Authentication & Account Settings**: Sign in, register an isolated customer account, 1-click Demo Login (`olivia@atlasandco.com` / `Demo@12345`), profile/notification preferences, password change, and logout.
2. **Shipments & Live Timeline**: Search & status filter, **Book Shipment** modal (atomic shipment + timeline + invoice + notification), editable delivery notes, and booking cancellation.
3. **Invoices & Payments**: Status filters, receipt download (`GET /api/invoices/:id/download`), and online invoice payment (`POST /api/invoices/:id/pay`).
4. **Support Desk & Conversation Threads**: Create categorized/prioritized tickets, view message threads, post replies, and resolve/reopen tickets.
5. **Live Notifications & Weekly Analytics**: Unread notification bell popover + Recharts weekly delivery volume chart.

---

## Local Development

### 1. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Local Environment
```bash
cd backend
cp .env.example .env
```
When `TURSO_DATABASE_URL` is left empty, the backend automatically uses the local SQLite database (`backend/database/caa_logistics.db`).

### 3. Run Locally (Backend + Frontend)
From the project root:
```bash
npm run dev
```
- **Frontend**: `http://127.0.0.1:3000`
- **Backend API**: `http://127.0.0.1:4000/api/health`

*(Demo Login: `olivia@atlasandco.com` / `Demo@12345`)*

---

## Migrating Local SQLite Data to Turso

1. Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in `backend/.env` (never commit `.env`!).
2. Run the backup + migration + verification script:
```bash
cd backend
npm run migrate:turso
```
This script creates a timestamped backup inside `backend/database/backups/`, reads your local SQLite database read-only, applies `database/schema.sql` to Turso, transfers all rows transactionally, and verifies row counts across all 7 tables.

---

## Deploying Backend & Frontend on Vercel

### 1. Deploy Backend (`backend/` Root Directory)
- Create/import a Vercel project pointing to this repository with **Root Directory** set to `backend`.
- Add these **Environment Variables** in Vercel Project Settings:
  - `NODE_ENV` = `production`
  - `TURSO_DATABASE_URL` = `libsql://caa-logistics-bakir008.aws-ap-south-1.turso.io`
  - `TURSO_AUTH_TOKEN` = `<your-turso-auth-token>`
  - `JWT_SECRET` = `<strong-random-32+-char-secret>`
  - `JWT_EXPIRES_IN` = `7d`
  - `FRONTEND_URL` = `https://customer-account-area-logistics-eight.vercel.app`
  - `CORS_ORIGIN` = `https://customer-account-area-logistics-eight.vercel.app`
- Deploy and verify `https://<your-backend>.vercel.app/api/health` returns `"database": "turso"`.

### 2. Connect Frontend (`frontend/` Root Directory)
- In the Vercel project for `https://customer-account-area-logistics-eight.vercel.app` (with **Root Directory** = `frontend`):
  - Add Environment Variable: `VITE_API_URL` = `https://<your-backend>.vercel.app`
  - Redeploy the frontend so Vite bakes `VITE_API_URL` into the production bundle.

---

## Testing

```bash
# Backend API & libSQL integration tests
npm run test:backend

# Frontend TypeScript check & Vite build
npm run build

# Playwright end-to-end browser tests
npm run test:e2e
```
