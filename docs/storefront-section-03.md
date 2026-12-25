# Storefront Studio Section 3

## Initial implementation matrix

| Status | Local findings |
| --- | --- |
| Completed and tested | Section 1 navigation, merchant overview, six templates, editor sections and ordering, branding, listings and responsive previews. Section 2 owner sessions, PostgreSQL drafts, immutable published snapshots, slug resolution, revision checks, version restore and owner-scoped image references. Existing QR browsing, ordering, service requests and token tracking. |
| Implemented but not tested in this milestone at inspection | Some original QR checkout paths and all individual template combinations. |
| Partially implemented | Public renderer uses the published snapshot and live catalogue. The renderer had no shopping cart, listing detail routes or customer checkout. Existing service requests accept enquiries about an offering without reserving a time slot. Hotel QR supports guest requests without room reservations. |
| Frontend demonstration only | Landing-page examples and test card/transfer controls in the local QR flow. |
| Missing | Customer accounts, merchant schedules and room inventory for reservations, and a customer notification dispatcher. Existing SSE sends dashboard activity. |
| Requires external configuration | Live payment provider and signed webhooks, transactional customer notification provider, and Cloudinary uploads. Environment inspection found database and development settings. |

Section 3 follows the requested milestone order. Storefront checkout uses the existing payment-on-fulfilment mode. Live payment work stops at the provider dependency.

## Completed milestones

1. **Published storefronts.** Reused the dashboard navigation and published renderer. Published snapshots can now include a public location, phone, email, WhatsApp number and social link. Merchants can add featured, promotional and gallery sections. Featured sections use the first four available products in the published catalogue order. Gallery sections use the existing image reference and section controls.
2. **Browsing and cart.** Added product and service search, product category filters, price and name sorting, shareable detail URLs and related products from the same category. The cart is stored per storefront slug with a key separate from the QR cart. Product options use the catalogue's existing add-ons. The storefront API exposes price, available listings and add-ons while private stock quantities stay on the server.
3. **Checkout and merchant orders.** Added merchant-configured pickup, flat-fee delivery and restaurant dine-in at configured tables. The published configuration controls availability of each fulfilment method. The existing open switch gates ordering. Checkout collects name, phone, email and the necessary fulfilment details. Existing server-side pricing and stock reservation validate each order. The server rejects outdated quote totals. New orders start unpaid, notify Live Orders through the existing SSE channel, and include a tokenized tracking link. Identical retries with the same submission key return the original order. The tracking page excludes contact and address details.

The catalogue currently provides one price, one primary image and add-ons. Separate discounts, tax rules, sizes, colours and variant-level inventory are outside the current data model. QR customers can still use the existing workflows. Hotel and service listings continue to point customers to the applicable QR experience.

## API and database

- `GET /api/storefronts/:slug` now includes public contact, available fulfilment methods and supported product options.
- `POST /api/storefronts/:slug/quote` validates published product selections, quantities and the fulfilment method, then returns the authoritative subtotal, fee and total.
- `POST /api/storefronts/:slug/orders` validates the guest details and quote, atomically reserves stock and writes a normal merchant order. The existing tracking and merchant order endpoints read the new orders.
- `007_storefront_checkout.sql` adds optional guest contact and fulfilment columns and a storefront-specific uniqueness constraint to the existing orders table. Local migration preserved the counts of businesses, catalogue items, orders, requests and storefronts.

## Verification and remaining dependencies

- Automated coverage exercises publication and draft privacy, browsing, price and stock changes, server totals, delivery validation, duplicate create requests, tenant-scoped order access and tokenized customer tracking. Existing manual-order and password-recovery regressions also run.
- In-app browser checks exercised filters, product details and options, quantity increases, a delivery quote, guest checkout, guest tracking and the same order appearing on the merchant board. The desktop storefront and tablet and mobile checkout layouts were verified in a temporary fixture.
- Milestone 4 needs an approved payment provider, sandbox credentials, a callback URL and a signed webhook configuration. Live payment initialization, verification and refunds are pending that dependency. The ordered milestones for booking, reservation overlap, enquiries, notifications and final SEO and production validation remain pending.
