# Storefront Studio Section 2

## Starting point

The existing Storefront overview already lived inside the restaurant, retail and hotel dashboard shells. The QR pages supplied customer browse, checkout, requests and tracking. The landing-page Showcase and supplied design package illustrated features without saving drafts or publishing merchant sites.

The running app uses Express, PostgreSQL and Ordexra cookie sessions. SQLite remains a legacy import source. The local configuration contains database, development port and demo-mode variables. No Cloudinary, Firebase or Firestore setup was found.

## Persistence and ownership

Migration `006_storefront_studio.sql` adds four tables. The storefront row holds a globally unique address, one draft per business and a revision. Published versions are immutable JSON snapshots, and the active version is a foreign key. A separate history records publish, unpublish, restore and address changes. Media references belong to the merchant.

Private Studio operations resolve the business from the existing session, then compare the dashboard slug against that business. A signed-out visitor gets 401. An authenticated merchant gets the same 404 for a missing business and a different merchant's private route. Existing demo access still applies to the original dashboard and QR flows.

The editor autosaves after 850 ms, supports explicit saves, and displays conflicts before allowing another write. Publishing validates references and changes the active snapshot and history in one transaction. Restore increments the draft revision and records the source version. Publishing the restored draft creates a new live version. Explicit address changes take effect immediately, and old addresses stop resolving.

## API

The existing dashboard business, catalogue and activity APIs provide the merchant context and metrics. The existing authentication, order, request and tracking APIs continue to serve the QR flow.

Private routes share the prefix `/api/admin/storefronts/:businessSlug`.

| Method and suffix | Purpose |
| --- | --- |
| GET | Read owner state, draft, versions, media references and recent activity |
| GET `/slug?value=…` | Check address availability |
| POST `/create` | Create an owner-scoped storefront |
| POST `/save` | Validate and save the supplied draft revision |
| POST `/slug` | Change the public address |
| POST `/publish`, `/unpublish` | Update the live pointer and add history |
| POST `/restore` | Copy a published snapshot into a new draft revision |
| POST `/media` | Register an HTTPS image reference |
| DELETE `/media/:mediaId` | Remove an unused image reference owned by the merchant |

`GET /api/storefronts/:slug` returns the active public configuration. The browser route is `/store/:storefrontSlug`. Publication saves the product and service selections, while listing names, prices and availability use current merchant records. Sold or out-of-stock products are omitted. Private stock quantities, authentication data and hidden sections are excluded. Customers use the existing QR page to transact.

## Media and next milestone

Image reference management accepts public HTTPS URLs and supports preview, replacement and removal of unused references. History retains image references used in snapshots. Direct file uploads, provider-side deletion and upload progress require a configured Cloudinary account, server-only credentials and a verified signed upload policy. Listing variants remain limited to the existing catalogue model. Server-rendered SEO and social previews are outside this milestone.

The next milestone is to configure and verify managed uploads, then add a storefront checkout and business-specific booking experiences using the existing transaction APIs.

## Local verification

Apply the additive migration with `npm run db:migrate` and restart the API. In the local PostgreSQL database, migration preserved the existing totals of 10 businesses, 38 catalogue items, six orders and one request. Browser checks used a temporary fixture for draft creation, autosave, manual save, refresh, publishing, private draft edits, restoration and unpublishing. The real merchant overview was opened without creating or publishing a storefront for that account.
