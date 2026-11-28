# ScanServe local testing

## Start the app

1. Run `npm install`.
2. Run `npm run seed` whenever you want to restore the sample database.
3. Run `npm run dev:all`.
4. Open the web address printed by Vite (normally `http://localhost:5173`). The API runs on `http://localhost:3001` and `/api` is proxied by Vite.

For testing from another phone on the same Wi-Fi, set `VITE_PUBLIC_BASE_URL=http://YOUR-COMPUTER-IP:5173` before starting. Vite listens on the local network. Windows Firewall may ask you to allow Node.js on private networks.

## Seeded businesses

- Restaurant: `/s/mama-put-kitchen?table=5` and `/dashboard?business=mama-put-kitchen`
- Hotel: `/s/azure-palm-hotel?room=101` and `/dashboard/hotel`
- Retail: `/s/mode-and-co?counter=1` and `/dashboard/retail`
- Service: `/s/june-hair-studio?counter=1`

## QR-code flow

1. Open a dashboard and choose its QR-code page.
2. Use **Simulate scan** to open the exact customer URL, or scan the displayed code with a phone.
3. Use **Download PNG** for a printable bitmap, or **Print QR codes** for the complete sheet.
4. Confirm the customer page shows the location from the QR query parameter.

## Orders, requests, and live status

1. From the customer page, add items and place an order (or submit a hotel/service request).
2. Keep the dashboard open in a second tab. The new record should appear automatically through server-sent events.
3. Accept it and move it through **New → In progress → Ready → Done**.
4. The customer's tracker refreshes from live events and also polls every three seconds, so it should reflect each status without a reload.

Repeat the flow for each model:

- Restaurant: scan a table URL, order food, and verify the table label on the restaurant dashboard.
- Hotel: scan a room URL, place a room-service order, then submit housekeeping or late checkout and verify both records on the hotel dashboard.
- Retail: test pickup and delivery from the shop page, including a delivery address.
- Service: choose a salon service, submit the booking/enquiry, and add one of the seeded salon products where offered.

Turn the dashboard's Open/Closed switch off and try submitting again from the customer page. The server rejects the order even if an old tab still appears open. Turn it back on to continue.

## Fake payments

Retail checkout contains a clearly labelled **TEST MODE** payment option. Choose pay now, then select successful, failed, or pending. Pay-on-pickup/delivery is the pay-later path. Test results create no real charge; the generated `TEST-...` reference and payment state are stored on the order and shown in the dashboard/API.

## API quick checks

- Health: `GET http://localhost:3001/api/health`
- Business: `GET /api/businesses/mama-put-kitchen`
- Catalogue: `GET /api/businesses/mama-put-kitchen/catalogue`
- Dashboard orders: `GET /api/admin/orders?slug=mama-put-kitchen`

The SQLite file is `server/data/scanserve.db`. It is created automatically and intentionally excluded from source control.
