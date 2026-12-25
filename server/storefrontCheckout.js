import { createHmac } from "node:crypto";
import { digest } from "./auth.js";
import { customerFields, loadBusiness, orderStation, priceItems, requireOpen, safeTotal } from "./checkout.js";
import { one, trackingView } from "./db.js";
import { emailAddress } from "./registration.js";
import { publishedStorefront, storefrontFulfilment } from "./storefront.js";
import { HttpError, choice, id, invalid, object, string } from "./validation.js";

async function quote(db, store, body, reserve = false) {
  requireOpen(store);
  const { methods, tables } = await storefrontFulfilment(db, store);
  if (!methods.length) throw new HttpError(409, "This storefront is not accepting online orders.");
  const fulfilment = choice(body.fulfilment ?? methods[0].id, methods.map(method => method.id), "fulfilment method");
  const method = methods.find(method => method.id === fulfilment);
  const table = fulfilment === "dine-in" && reserve ? choice(body.table, tables, "table") : null;
  const published = new Set(store.configuration.draft.products);
  if (!Array.isArray(body.items) || body.items.length > 50) invalid("Choose between 1 and 50 order lines.");
  if (body.items.some(line => !published.has(id(object(line, "Order line").id, "catalogue item")))) {
    throw new HttpError(409, "An item is no longer shown on this storefront.");
  }
  const { lines, total: subtotal } = await priceItems(db, store.id, body.items, { reserve });
  return { fulfilment, table, lines, subtotal, fee: method.fee, total: safeTotal(subtotal + method.fee) };
}

export async function storefrontQuote(db, slug, input) {
  const { fulfilment, subtotal, fee, total } = await quote(db, await publishedStorefront(db, slug), object(input));
  return { fulfilment, subtotal, fee, total };
}

export async function storefrontOrder(db, slug, input) {
  const body = object(input);
  const submissionKey = string(body.submissionKey, "submission key", 64, true);
  if (!/^[a-f0-9]{64}$/.test(submissionKey)) invalid("Invalid submission key.");
  if (body.paymentReference != null || (body.paymentMethod != null && body.paymentMethod !== "Pay on delivery / pickup")) {
    invalid("Storefront orders use payment on fulfilment.");
  }
  const [, name, phone] = customerFields(body);
  if (!name || !phone) invalid("Enter your name and phone number.");
  const email = emailAddress(body.customerEmail);
  const notes = string(body.notes, "order notes", 2000);
  string(body.fulfilment, "fulfilment method", 20, true);
  const address = body.fulfilment === "delivery" ? string(body.address, "delivery address", 500, true) : null;
  const expectedTotal = safeTotal(body.expectedTotal);
  const fingerprint = digest(JSON.stringify([name, phone, email, notes, address, body.fulfilment, body.table, body.items, expectedTotal]));
  const keyHash = digest(submissionKey);
  return db.transaction(async client => {
    const first = await publishedStorefront(client, slug);
    await loadBusiness(client, { byId: true, value: first.id }, true);
    const store = await publishedStorefront(client, slug);
    if (first.id !== store.id) throw new HttpError(409, "This storefront changed. Refresh and try again.");
    const { secret } = await one(client, "SELECT secret FROM checkout_signing_key WHERE singleton = true");
    const trackingToken = createHmac("sha256", secret).update(JSON.stringify(["storefront-order", store.id, submissionKey])).digest("hex");
    const existing = await one(client, "SELECT * FROM orders WHERE business_id = $1 AND checkout_hash = $2 AND fulfilment IS NOT NULL", [store.id, keyHash]);
    if (existing) {
      if (existing.checkout_request_hash !== fingerprint) throw new HttpError(409, "This submission key was already used for a different order.");
      return { order: { ...trackingView(existing, "order"), trackingToken }, businessId: store.id, created: false };
    }
    const priced = await quote(client, store, body, true);
    if (priced.total !== expectedTotal) throw new HttpError(409, "The total changed. Review a new quote before placing your order.");
    const location = priced.table || (priced.fulfilment === "delivery" ? "Storefront delivery" : "Storefront pickup");
    const order = await one(client, `INSERT INTO orders (business_id, location_label, customer_name, customer_phone, customer_email,
      items_json, total, station, payment_status, payment_method, notes, tracking_hash, payment_source, checkout_hash,
      checkout_request_hash, fulfilment, delivery_address, delivery_fee)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'unpaid','Pay on delivery / pickup',$9,$10,'offline',$11,$12,$13,$14,$15) RETURNING *`,
    [store.id, location, name, phone, email, JSON.stringify(priced.lines), priced.total, orderStation(store, location),
      notes, digest(trackingToken), keyHash, fingerprint, priced.fulfilment, address, priced.fee]);
    return { order: { ...trackingView(order, "order"), trackingToken }, businessId: store.id, created: true };
  });
}
