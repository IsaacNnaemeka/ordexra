import { digest, token } from "./auth.js";
import { businessStations, json, one } from "./db.js";
import { HttpError, choice, id, integer, invalid, maxId, object, string, strings } from "./validation.js";

export const paymentMethods = ["Pay later", "Pay on delivery / pickup", "Pay on pickup", "Pay on delivery", "Cash", "Test card", "Test transfer"];
const testMethods = paymentMethods.slice(-2);

export async function loadBusiness(db, input, lock = false) {
  const business = await one(db, `SELECT * FROM businesses WHERE ${input.byId ? "id" : "slug"} = $1${lock ? " FOR UPDATE" : ""}`, [input.value]);
  if (!business) throw new HttpError(404, "Business not found.");
  return business;
}

export function requireOpen(business) {
  if (!business.is_open) throw new HttpError(409, "This business is currently closed.");
}

export async function priceItems(db, businessId, submitted, { reserve = false, optional = false } = {}) {
  if (optional && submitted == null) return { lines: [], total: 0 };
  if (!Array.isArray(submitted) || submitted.length > 50 || (!optional && !submitted.length)) invalid("Choose between 1 and 50 order lines.");
  if (!submitted.length) return { lines: [], total: 0 };
  const lines = submitted.map((value) => {
    const line = object(value, "Order line");
    return {
      id: id(line.id, "catalogue item"),
      quantity: integer(line.quantity, "quantity", 1, 100),
      options: line.options == null ? [] : strings(line.options, "add-on", 20, 100),
      note: string(line.note, "item note", 500),
      variant: string(line.variant, "variant", 100),
    };
  });
  const ids = [...new Set(lines.map((line) => line.id))];
  const { rows } = await db.query(`SELECT id, name, price, addons, is_sold, stock FROM items
    WHERE business_id = $1 AND id = ANY($2::integer[]) ORDER BY id${reserve ? " FOR UPDATE" : ""}`, [businessId, ids]);
  const items = new Map(rows.map((row) => [row.id, row]));
  const quantities = new Map();
  let total = 0;
  const priced = lines.map((line) => {
    const item = items.get(line.id);
    if (!item || item.is_sold || !Number.isInteger(item.price) || item.price < 0) {
      throw new HttpError(409, "An item is unavailable. Refresh the catalogue and try again.");
    }
    if (line.variant || new Set(line.options).size !== line.options.length ||
      line.options.some((option) => !json(item.addons).includes(option))) invalid("An item option is invalid.");
    const quantity = (quantities.get(item.id) || 0) + line.quantity;
    if (item.stock != null && item.stock < quantity) throw new HttpError(409, `Insufficient stock for ${item.name}.`);
    quantities.set(item.id, quantity);
    total += item.price * line.quantity;
    return { ...line, name: item.name, price: item.price, reservedStock: reserve && item.stock != null };
  });
  safeTotal(total);
  if (reserve) {
    for (const item of rows) {
      if (item.stock == null) continue;
      await db.query("UPDATE items SET stock = stock - $1 WHERE id = $2 AND business_id = $3", [quantities.get(item.id), item.id, businessId]);
    }
  }
  return { lines: priced, total };
}

export function safeTotal(total) {
  return integer(total, "order total", 0, maxId);
}

export async function testPayment(db, input, business, demo) {
  if (!demo) throw new HttpError(404, "Test payments are unavailable.");
  requireOpen(business);
  const outcome = choice(input.outcome, ["success", "pending", "failed"], "test outcome");
  const method = choice(input.method, testMethods, "payment method");
  const { total } = await priceItems(db, business.id, input.items);
  const status = outcome === "success" ? "paid" : outcome;
  const reference = `TEST-${token()}`;
  await db.query(`INSERT INTO test_payments (reference, business_id, amount, status, method, expires_at)
    VALUES ($1, $2, $3, $4, $5, now() + interval '15 minutes')`, [digest(reference), business.id, total, status, method]);
  return { status, reference, message: `Test payment ${status}` };
}

export async function resolvePayment(db, body, businessId, total, demo) {
  const method = choice(body.paymentMethod ?? body.method ?? "Pay later", paymentMethods, "payment method");
  if (!testMethods.includes(method)) {
    if (body.paymentReference != null) invalid("A payment reference is invalid for this payment method.");
    return { method, status: "unpaid", reference: null, source: "offline" };
  }
  if (!demo) invalid("Choose an offline payment method.");
  if (typeof body.paymentReference !== "string" || !/^TEST-[a-f0-9]{64}$/.test(body.paymentReference)) invalid("Invalid test payment reference.");
  const receipt = await one(db, `UPDATE test_payments SET consumed_at = now() WHERE reference = $1 AND business_id = $2
    AND amount = $3 AND method = $4 AND status IN ('paid','pending') AND expires_at > now() AND consumed_at IS NULL
    RETURNING status`, [digest(body.paymentReference), businessId, total, method]);
  if (!receipt) throw new HttpError(409, "Test payment could not be verified. Start checkout again.");
  return { method, status: receipt.status, reference: `TEST-…${body.paymentReference.slice(-8)}`, source: "test" };
}

export function customerFields(body) {
  const customer = body.customer == null ? {} : object(body.customer, "Customer");
  const phone = string(body.customerPhone ?? customer.phone, "customer phone", 35);
  if (phone && (!/^\+?[\d ().-]+$/.test(phone) || phone.replace(/\D/g, "").length < 7)) invalid("Enter a valid customer phone number.");
  return [
    string(body.locationLabel ?? body.loc, "location", 120) || "Online QR",
    string(body.customerName ?? customer.name, "customer name", 120),
    phone,
  ];
}

function tableStation(business, location) {
  return /^table\s+\S/i.test(location || "") && businessStations(business).includes("Table") ? "Table" : null;
}

export function orderStation(business, location) {
  const table = tableStation(business, location);
  if (table) return table;
  const stations = businessStations(business).filter(station => station !== "Table");
  const preferred = business.type === "retail" ? "Packing" : business.type === "hotel" ? "Kitchen" : "Counter";
  return stations.includes(preferred) ? preferred : stations[0] || preferred;
}

export async function prepareRequest(db, body, business, location) {
  const title = string(body.service, "service", 120, true);
  const definition = json(business.services).find((service) => (service.title || service.name) === title);
  const quickAction = ["restaurant", "cafe", "bar"].includes(business.type) && ["Call waiter", "Request bill"].includes(title);
  if (!definition && !quickAction) invalid("Choose a service offered by this business.");
  const details = string(body.details ?? body.notes, "request details", 2000);
  const option = string(body.option, "service option", 120);
  if (definition?.options?.length) choice(option, definition.options, "service option");
  else if (option) invalid("This service has no options.");
  const { lines, total } = await priceItems(db, business.id, body.items, { reserve: true, optional: true });
  return {
    title, lines, details: [option, details].filter(Boolean).join(" · "),
    total: safeTotal(total + (definition?.price ?? 0)),
    station: tableStation(business, location) || definition?.station || orderStation(business),
  };
}
