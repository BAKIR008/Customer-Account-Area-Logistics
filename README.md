# CAA Logistics Customer Portal

A responsive React portal concept for customers of CAA Logistics. It brings everyday delivery and account tasks into one place: review shipment activity, find a shipment, download invoice details, and contact support.

> **Project status:** This repository currently contains a front-end demo powered by local sample data. It does not connect to a production API, provide real authentication, or create server-side support tickets or invoices. Do not use the sample data for operational, financial, or personal decisions.

## Contents

- [Who it is for](#who-it-is-for)
- [Problems it is designed to solve](#problems-it-is-designed-to-solve)
- [What the portal does](#what-the-portal-does)
- [How individuals use it](#how-individuals-use-it)
- [How it works](#how-it-works)
- [Technology](#technology)
- [Run locally](#run-locally)
- [Production build and checks](#production-build-and-checks)
- [Project structure](#project-structure)
- [Data, privacy, and security](#data-privacy-and-security)
- [Known limitations and next steps](#known-limitations-and-next-steps)

## Who it is for

The experience is intended for people who need a straightforward view of logistics activity connected to an account, including:

- **Individuals and recipients** who want to check delivery status and estimated arrival information.
- **Small-business owners** who need to review shipments, recipient details, and billing records without navigating several tools.
- **Operations and office coordinators** who monitor multiple deliveries and need a place to find invoice details or raise a support question.
- **Customer-support teams** (in a future backend-connected version) who need requests to arrive with useful shipment context.

The sample profile represents Olivia Martin at Atlas & Co. The names, addresses, tracking information, amounts, dates, and tickets shown in the demo are illustrative only.

## Problems it is designed to solve

Logistics customers often have to move between tracking pages, email threads, and billing documents to answer simple questions. This portal is designed to make those tasks easier by:

1. **Making delivery activity easier to scan.** A summary highlights active deliveries and recent activity; a shipment list makes it possible to search by tracking reference, recipient, or status.
2. **Putting billing information near shipment information.** Invoice references, issue and due dates, amounts, and payment status are presented together, with a download action for each record.
3. **Providing a clear support entry point.** Customers can submit a subject and message and see the new request appear in the request list during the current app session.
4. **Reducing friction on different devices.** The layout adapts for smaller screens and provides a collapsible navigation drawer on mobile.
5. **Making the interface easier to use.** Navigation uses buttons with visible labels, forms have labels and native required-field validation, dialogs identify themselves to assistive technology, and keyboard focus is visible. Motion is reduced when the operating system requests reduced motion.

These are the goals of the front-end experience. Live tracking, persistent records, and actual support responses require a connected service and are not provided by this demo.

## What the portal does

### Overview

The starting page summarizes active deliveries, deliveries this month, the displayed outstanding balance, and open support requests. It also shows a short shipment list and outstanding invoices. The summary values are demo content, not calculations from a live account.

### Shipments

The shipment area lists sample shipment references, recipients, delivery status, delivery date, and estimated arrival. Use the search field to filter the rows by reference, recipient, or status. The **Details** action displays a short status message; it does not open a live carrier-tracking view.

### Invoices

The invoice list shows the invoice number, related shipment reference, dates, amount, and status. Selecting **Download** saves a small `.txt` file containing those displayed fields. It is not a formatted PDF or a tax/accounting document, and in a production application this content should come from a verified billing API.

### Support

Select **Support**, then **New request**. Enter a subject and message and submit the form. Required fields and minimum lengths are checked by the browser. A successful submission adds a request to the in-memory list and displays a confirmation. The request disappears on refresh because it is not sent to or stored by a backend.

### Navigation and responsive behavior

The left navigation switches between Overview, Shipments, Invoices, and Support. On narrow screens it becomes a menu drawer that can be opened and closed. Tables remain horizontally scrollable on smaller screens so their columns are not silently truncated.

## How individuals use it

1. Start the development server using the instructions below and open `http://127.0.0.1:3000/`.
2. Review the Overview to see the example account summary and recent deliveries.
3. Open **Shipments** and search for a reference (for example, `CAA-8241`) or recipient name.
4. Open **Invoices** to review sample balances and download an invoice detail text file.
5. Open **Support**, choose **New request**, and submit a sample question to see the confirmation and updated request list.
6. Resize the browser or use a mobile viewport to explore the responsive navigation and layouts.

No sign-in is required in this demo. That is a development convenience, **not** a security feature or a recommended production access model.

## How it works

- `src/main.tsx` mounts the React application and router.
- `src/App.tsx` defines the route shell and loads the Home page.
- `src/pages/Home.tsx` contains the portal navigation, dashboard sections, shipment search, invoice download action, and support request form.
- `src/data/mock-data.ts` supplies the static profile, shipments, invoices, and existing support tickets.
- `src/types/index.ts` defines TypeScript models for those records.
- `src/index.css` contains the visual system, responsive rules, focus states, animations, and reduced-motion handling.
- `src/components/ui/` contains shared UI primitives; `src/components/shared/` contains shared portal elements and loading/error/empty-state components.
- `e2e/customer-journey.spec.ts` describes the main Playwright journey: view/search shipments, download an invoice, and submit a support request.
- `playwright.config.ts` configures the test server URL and Playwright browser profile.

Shipment filtering is performed in the browser from the imported sample array. Support submissions update React component state. Invoice downloads are produced in the browser with a `Blob` from sample fields. None of these actions currently makes an HTTP request.

## Technology

- React 19 and TypeScript
- Vite 7 for local development and production bundling
- React Router for client-side routing
- Tailwind CSS, custom CSS, and a set of Radix-based UI primitives
- Lucide icons
- Playwright for browser-based end-to-end testing

## Run locally

### Requirements

- Node.js with npm
- The npm dependencies installed from `package-lock.json`

### Install and start

```bash
npm install
npm run dev
```

Vite serves the application at `http://127.0.0.1:3000/` by default. Stop the development server with `Ctrl+C` in the terminal where it is running.

### Other commands

```bash
npm run build       # Type-check and create the production bundle in dist/
npm run preview     # Preview the production bundle locally
npm run lint        # Run ESLint across the project
npm exec playwright test  # Run the end-to-end test suite
```

Playwright requires its browser binary to be installed once on a new machine:

```bash
npm exec playwright install chromium
```

The test configuration starts a Vite server if one is not already available. Browser execution may require an environment that permits Playwright to launch Chromium.

## Project structure

```text
.
├── e2e/                         # Playwright customer journey
├── src/
│   ├── components/
│   │   ├── shared/               # Shared brand, headers, and UI states
│   │   └── ui/                   # Reusable interface primitives
│   ├── data/mock-data.ts         # Demo records
│   ├── hooks/                    # Shared React hooks
│   ├── lib/                      # Utilities and error types
│   ├── pages/Home.tsx            # Portal screen and interactions
│   ├── types/index.ts            # Data model types
│   ├── App.tsx                   # Routes
│   ├── App.css                   # Starter stylesheet (not used by the portal screen)
│   └── index.css                 # Global styles and responsive design
├── playwright.config.ts
├── package.json
└── vite.config.ts
```

## Data, privacy, and security

This build is a client-only prototype. The displayed profile and account records are compiled into the front-end bundle as sample data, and support requests live only in browser memory. There is no session cookie, identity provider, authorization layer, database, API server, or server-generated invoice. The “Secure portal” text in the interface is illustrative and must not be interpreted as evidence of encryption or authenticated access.

Before using real customer data, add a backend that authenticates users, checks account-level authorization on every request, validates input server-side, stores support requests, and generates invoice files from trusted billing records. Use secure, HTTP-only, same-site session cookies (or another reviewed authentication design), CSRF protections where appropriate, HTTPS, access logging that avoids sensitive data, and suitable retention controls. Never put secrets or private API credentials in the Vite client bundle.

## Known limitations and next steps

- **No live API:** the UI imports static sample data. Connect customer-scoped endpoints for profile, shipment, invoice, and support data.
- **No secure session handling:** implement sign-in, session renewal/expiry, sign-out, and server-side authorization before exposing customer information.
- **Demo invoice format:** downloads are plain text. Replace with a server-generated PDF or a secure invoice download endpoint.
- **Non-persistent support:** connect submission to a ticketing endpoint and reload ticket state from the service.
- **Loading/error/empty states:** shared state components exist, but the current Home screen uses local sample data and does not exercise real network loading and failure paths. Wire these components to API requests and test them when integration is added.
- **Test environment:** the main Playwright test is included; install Chromium and run it in a host where browser process launching is allowed.

## License

No license is currently specified. Add a `LICENSE` file before redistributing this project if a particular open-source license is intended.

## Local API implementation

This application includes a local Node.js API in server/index.js. Start the API and Vite frontend together with 
pm run dev:full; the portal is at http://127.0.0.1:3000 and API health is available at http://127.0.0.1:4000/api/health. The Vite server proxies /api requests to the API. GET /api/portal loads profile, shipment, invoice, and support-ticket data; POST /api/tickets validates and stores a new support request; GET /api/tickets reads saved requests. server/data/store.json is initialized with illustrative sample data and ignored by Git so local support requests persist without committing account records. This JSON file is for a single local demo only, not concurrent production use. The app has no real sign-in or account-level authorization, and sample shipments/invoices and text downloads are not operational logistics or billing records. Do not expose the local API publicly or use real customer data without a reviewed authentication, authorization, database, and integrations design.
