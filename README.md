# Ordexra

Ordexra is a React and Express application for QR-based ordering, service requests, and business dashboards.

## Project status

The visual design, sample businesses, catalogue content, prices, and images are demonstrations. The current work focuses on exercising the main customer and business workflows; the styling is not the final product design.

This is a functional prototype, not a production service:

- Customer orders and service requests are saved to PostgreSQL and persist between runs.
- Payments are simulated. The app does not connect to Paystack, Monnify, or another payment provider and does not charge money.
- Signup stores a business registration and password hash in PostgreSQL. Owners can sign in to open their dashboard. Seeded demo dashboards can be opened when local demo mode is enabled.
- Some dashboard controls and integrations are illustrative and may not save changes.
- Use only the supplied sample businesses and test data. Do not enter real customer, payment, or business information.

## Run it locally

Use Node.js 22 or newer, npm, and a running PostgreSQL server. Create a local `.env` file with `DATABASE_URL` before running the migration:

```bash
git clone <repository-url>
cd <repository-folder>
npm ci
npm run db:migrate
npm run dev:all
```

`npm ci` installs the exact dependency versions recorded in `package-lock.json`. `npm run dev:all` starts both the Vite website and Express API:

- Website: `http://localhost:5173`
- API health check: `http://localhost:3001/api/health`

Keep the terminal running while you use the app. Running only `npm run dev` starts the website without the API, so customer pages and dashboards that load data will not work.

Start your local PostgreSQL server and set `DATABASE_URL` in the ignored `.env` file before running migrations. The API uses this existing database and preserves its records. For a new development database, optionally add the sample businesses:

```bash
npm run seed
```

Set `ENABLE_LOCAL_DEMOS=true` in the local environment to open seeded demo dashboards without signing in. Set `DEV_WEB_PORT` or `PORT` to change the website or API port, respectively.

## Try the sample flows

Open the landing page at `http://localhost:5173`, or go directly to a customer page:

| Sample business | Customer page |
| --- | --- |
| Mama Put Kitchen | `/s/mama-put-kitchen?table=5` |
| Azure Palm Hotel | `/s/azure-palm-hotel?room=101` |
| Mode & Co. | `/s/mode-and-co?counter=1` |
| June Hair Studio | `/s/june-hair-studio?counter=1` |

The core customer-to-business flow is:

1. A customer opens a QR-linked page. The table, room, or counter is read from the URL.
2. They browse the business catalogue, add items, and place an order, or submit a service request.
3. Checkout can use a simulated payment outcome or the pay-later option. No real payment is made.
4. The API saves the order or request in PostgreSQL and notifies the relevant dashboard.
5. Staff update its status through **New → In progress → Ready → Done**. The customer can track status and see their recent records.

For a step-by-step test checklist, see [TESTING.md](./TESTING.md).

## Dashboards

These sample dashboard routes are available when local demo mode is enabled:

| Dashboard | Route | Main areas |
| --- | --- | --- |
| Restaurant — Mama Put Kitchen | `/dashboard` (or `/dashboard?business=mama-put-kitchen`) | Live orders, catalogue, QR codes, payments, reports, team, and settings |
| Hotel — Azure Palm Hotel | `/dashboard/hotel` | Live requests, food and services, rooms, QR codes, payments, reports, team, and settings |
| Retail — Mode & Co. | `/dashboard/retail` | Live orders, products, inventory, QR codes, payments, reports, team, and settings |

The salon/service sample has a customer page at `/s/june-hair-studio`; there is not a dedicated salon dashboard route yet. The restaurant dashboard is implemented separately from the shared hotel and retail dashboard.

## Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev:all` | Starts the website and API for local development |
| `npm run dev` | Starts only the Vite website |
| `npm run dev:server` | Starts only the API |
| `npm run seed` | Adds sample businesses to the configured PostgreSQL database |
| `npm run build` | Builds the production frontend into `dist/` |
| `npm run preview` | Previews the built frontend locally |

## Project layout

- `src/App.jsx` — landing page and page sections.
- `src/Showcase.jsx` — storefront and insights demo sections.
- `src/main.jsx` — browser routes.
- `src/BusinessDashboard.jsx` — restaurant dashboard.
- `src/QRBusinessDashboard.jsx` — shared hotel and retail dashboards.
- `src/pages/customer/ScanPage.jsx` — customer QR-page flow.
- `src/components/customer/` — restaurant, hotel, retail, service, checkout, and history experiences.
- `src/services/api.js` — browser-to-API requests.
- `server/index.js` — Express API and live-update events.
- `server/db.js` and `server/seed.js` — SQLite schema and sample data.

## Before using real data or hosting for real businesses

The current API is intended for local demos and uses a local SQLite file. Owner login requires the API to be served at the same origin as the app, as with the local Vite proxy. Staff login, credential enrollment for older registrations, password recovery, and production hardening are still pending.
