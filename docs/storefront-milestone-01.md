# Storefront milestone 01

## Implementation inventory

| Area | Existing implementation | Milestone decision |
| --- | --- | --- |
| Merchant workspace | Restaurant and shared hotel/retail shells, responsive navigation, owner sessions and business authorization | Add Storefront as a nested route in each existing shell |
| Customer experiences | `ScanPage` selects restaurant, retail, hotel or service UI for the existing `/s/:businessSlug` route. Orders, requests and catalogue reads use the API. | Link to the existing customer page as a QR preview |
| Demonstrations | `Showcase.jsx` and landing-page product examples present sample experiences. `Ordexra_Storefront_UI.zip` was found in Downloads and supplies a standalone prototype. | Keep demonstration data out of the merchant overview |
| Catalogue and activity | Business-scoped catalogue and activity APIs exist. The admin orders endpoint combines orders and requests. Service definitions are available on the business record. | Count catalogue items and actual configured services. Count only order records as orders. |
| Website settings | The checkout contains no merchant storefront draft, template assignment, editor or publication record. | Label unavailable actions and omit unsupported URLs, timestamps and progress |

The backend runs on PostgreSQL. The legacy SQLite schema was inspected read-only. Both models link catalogue categories, items, locations, orders and requests to a business. PostgreSQL also holds the merchant registrations, credentials and sessions used by the current API. This milestone needs no migration or new endpoint.

The overview reuses `GET /api/businesses/:slug`, `GET /api/admin/businesses/:id`, `GET /api/businesses/:slug/catalogue` and `GET /api/admin/orders?businessId=…` through the existing dashboard loader. Existing business events refresh catalogue and activity data. QR visibility and order acceptance are independent of website publication.

## Next milestone

Add one owner-scoped storefront draft per business and implement template selection with a real saved template identifier. Expose draft creation and retrieval through the existing authorization layer. Use that record to populate the overview before implementing the visual editor and publishing.
