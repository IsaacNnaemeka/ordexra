import express from "express";
import cors from "cors";
import { digest, findOwner, sessionManager, token } from "./auth.js";
import { businessStations, businessView, catalogueView, json, one, orderView, trackingView } from "./db.js";
import { createEventStreams } from "./events.js";
import { emailAddress, register } from "./registration.js";
import { checkResetToken, recoveryDelivery, resetPassword, sendResetLinks } from "./passwordRecovery.js";
import { itemFields, saveCategory, writeItem } from "./catalogue.js";
import { customerFields, loadBusiness, orderStation, prepareRequest, priceItems, requireOpen, resolvePayment, testPayment } from "./checkout.js";
import { HttpError, bool, choice, id, invalid, object, slug, string, strings } from "./validation.js";
import { addMediaReference, changeStudio, deleteMediaReference, publicStorefront, studioState } from "./storefront.js";
import { storefrontOrder, storefrontQuote } from "./storefrontCheckout.js";

const readMethods = ["GET", "HEAD", "OPTIONS"];
const statuses = ["new", "preparing", "ready", "done", "cancelled"];
const orderTransitions = {
  new: ["preparing", "cancelled"],
  preparing: ["ready"],
  ready: ["done"],
};
const originHeaders = ["Content-Type", "Authorization", "X-Ordexra-Request"];

function businessRef(businessId, businessSlug) {
  return businessId != null ? { byId: true, value: id(businessId, "business ID") } : { value: slug(businessSlug) };
}

function missing() {
  throw new HttpError(404, "Record not found.");
}

export function createApp(db, config, { delivery = recoveryDelivery(config) } = {}) {
  const app = express();
  const sessions = sessionManager(db, config.production);
  const events = createEventStreams(sessions);
  const api = express.Router();
  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxy);
  app.use((_req, res, next) => {
    res.set({ "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "Cache-Control": "no-store" });
    next();
  });
  app.use("/api", (req, _res, next) => {
    const origin = req.get("origin");
    if (origin && !config.origins.includes(origin)) throw new HttpError(403, "Origin is not allowed.");
    next();
  });
  app.use("/api", cors({
    origin: (origin, callback) => callback(null, origin || false),
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: originHeaders,
    maxAge: 600,
  }));
  app.use("/api", (req, _res, next) => {
    if (!readMethods.includes(req.method)) {
      if (req.get("X-Ordexra-Request") !== "1") throw new HttpError(403, "Missing request protection header.");
      if (req.method !== "DELETE" && !req.is("application/json")) throw new HttpError(415, "Use application/json.");
    }
    next();
  });
  const standardJson = express.json({ limit: "64kb", inflate: false });
  const draftJson = express.json({ limit: "320kb", inflate: false });
  app.use("/api", (req, res, next) => {
    const parser = req.method === "POST" && /^\/admin\/storefronts\/[^/]+\/save\/?$/.test(req.path) ? draftJson : standardJson;
    return parser(req, res, next);
  }, api);

  function rateLimit(namespace, max) {
    return async (req, res, next) => {
      const key = digest(`${namespace}:${req.ip}`);
      const row = await one(db, `INSERT INTO rate_limits VALUES ($1, 1, now() + interval '1 minute')
        ON CONFLICT (bucket) DO UPDATE SET
          attempts = CASE WHEN rate_limits.expires_at <= now() THEN 1 ELSE LEAST(rate_limits.attempts + 1, $2::integer) END,
          expires_at = CASE WHEN rate_limits.expires_at <= now() THEN EXCLUDED.expires_at ELSE rate_limits.expires_at END
        RETURNING attempts`, [key, max + 1]);
      if (row.attempts > max) return res.set("Retry-After", "60").status(429).json({ error: "Too many requests. Try again in a minute." });
      next();
    };
  }

  async function requireBusinessAdmin(req, business, client = db) {
    const session = await sessions.get(req, client);
    if (session?.business_id === business.id) return session;
    if (config.demo && business.is_demo && !session) return null;
    throw new HttpError(session ? 403 : 401, session ? "This dashboard belongs to another business." : "Log in to open this dashboard.");
  }

  async function storefrontOwner(req, client = db, lock = false) {
    const session = await sessions.get(req, client);
    if (!session) throw new HttpError(401, "Log in to open Storefront Studio.");
    const business = await one(client, `SELECT b.*, r.business_type FROM businesses b
      JOIN business_registrations r ON r.business_id = b.id WHERE b.id = $1 AND b.slug = $2${lock ? " FOR UPDATE OF b" : ""}`,
    [session.business_id, slug(req.params.businessSlug)]);
    return business || missing();
  }

  api.get("/admin/storefronts/:businessSlug", async (req, res) => {
    res.json(await studioState(db, await storefrontOwner(req)));
  });

  api.get("/admin/storefronts/:businessSlug/slug", async (req, res) => {
    const business = await storefrontOwner(req);
    const taken = await one(db, "SELECT 1 FROM storefronts WHERE slug = $1 AND business_id <> $2", [slug(req.query.value), business.id]);
    res.json({ available: !taken });
  });

  api.post("/admin/storefronts/:businessSlug/media", async (req, res) => {
    const media = await db.transaction(async client => {
      const business = await storefrontOwner(req, client, true);
      return addMediaReference(client, business.id, req.body);
    });
    res.status(201).json(media);
  });

  api.delete("/admin/storefronts/:businessSlug/media/:mediaId", async (req, res) => {
    await db.transaction(async client => {
      const business = await storefrontOwner(req, client, true);
      await deleteMediaReference(client, business.id, id(req.params.mediaId, "image reference"));
    });
    res.sendStatus(204);
  });

  api.post("/admin/storefronts/:businessSlug/:action", async (req, res) => {
    const result = await db.transaction(async client => {
      const business = await storefrontOwner(req, client, true);
      const action = choice(req.params.action, ["create", "save", "slug", "publish", "unpublish", "restore"], "storefront operation");
      return changeStudio(client, business, action, req.body);
    });
    res.status(req.params.action === "create" ? 201 : 200).json(result);
  });

  api.get("/storefronts/:slug", async (req, res) => {
    res.json(await publicStorefront(db, req.params.slug));
  });

  async function managedRecord(req, client, table) {
    const recordId = id(req.params.id);
    const session = await sessions.get(req, client);
    if (!session && !config.demo) throw new HttpError(401, "Log in to manage records.");
    const row = await one(client, `SELECT r.* FROM ${table} r JOIN businesses b ON b.id = r.business_id
      WHERE r.id = $1 AND (r.business_id = $2 OR ($3 AND b.is_demo)) FOR UPDATE OF r`,
    [recordId, session?.business_id ?? null, config.demo && !session]);
    return row || missing();
  }

  async function trackedRecord(req, table) {
    const recordId = id(req.params.id ?? req.query.id);
    const value = /^Bearer ([a-f0-9]{64})$/.exec(req.get("authorization") || "")?.[1];
    if (!value) return missing();
    const row = await one(db, `SELECT * FROM ${table} WHERE id = $1 AND tracking_hash = $2`, [recordId, digest(value)]);
    return row || missing();
  }

  api.get("/live", (_req, res) => res.json({ ok: true }));
  api.get("/health", async (_req, res) => {
    try {
      await db.query("SELECT 1 FROM schema_migrations LIMIT 1");
      res.json({ ok: true, database: "postgresql" });
    } catch {
      res.status(503).json({ ok: false });
    }
  });

  api.post("/auth/login", rateLimit("login", 10), async (req, res) => {
    const body = object(req.body);
    const email = emailAddress(body.email);
    if (typeof body.password !== "string" || !body.password || body.password.length > 128) invalid("Enter your password.");
    const business = await findOwner(db, email, body.password);
    if (!business) throw new HttpError(401, "Email or password is incorrect.");
    await sessions.start(req, res, business.id, business.password_hash);
    res.json({ slug: business.slug, type: business.type });
  });
  api.post("/auth/logout", async (req, res) => {
    await sessions.end(req, res);
    res.sendStatus(204);
  });
  api.post("/auth/forgot-password", rateLimit("forgot-password", 5), async (req, res) => {
    const email = emailAddress(object(req.body).email);
    if (!delivery) throw new HttpError(503, "Password recovery email is temporarily unavailable. Try again later.");
    res.status(202).json({ accepted: true });
    void sendResetLinks(db, delivery, email).catch(() => console.error("Password recovery delivery failed."));
  });
  api.post("/auth/reset-password/check", rateLimit("reset-check", 30), async (req, res) => {
    await checkResetToken(db, object(req.body).token);
    res.sendStatus(204);
  });
  api.post("/auth/reset-password", rateLimit("password-reset", 10), async (req, res) => {
    const { token, password } = object(req.body);
    await resetPassword(db, token, password);
    res.sendStatus(204);
  });
  api.post("/businesses", rateLimit("signup", 8), async (req, res) => {
    const business = await register(db, object(req.body));
    await sessions.start(req, res, business.id, business.password_hash);
    res.status(business.created ? 201 : 200).json({ slug: business.slug, type: business.type });
  });

  api.get("/businesses/:slug", async (req, res) => {
    const row = await loadBusiness(db, businessRef(null, req.params.slug));
    res.json({ ...businessView(row), testPayments: config.demo });
  });
  api.get("/businesses/:slug/catalogue", async (req, res) => {
    const business = await loadBusiness(db, businessRef(null, req.params.slug));
    res.json(await catalogueView(db, business.id));
  });
  api.get("/admin/businesses/:id", async (req, res) => {
    const business = await loadBusiness(db, businessRef(req.params.id));
    await requireBusinessAdmin(req, business);
    const { rows: codes } = await db.query("SELECT id, label, code FROM tables_or_rooms WHERE business_id = $1 ORDER BY id", [business.id]);
    const { rows: categories } = await db.query("SELECT id, name FROM categories WHERE business_id = $1 ORDER BY sort_order, id", [business.id]);
    res.json({ ...businessView(business), isDemo: Boolean(business.is_demo), codes, categories });
  });
  async function changeCategory(req, change) {
    const ref = businessRef(req.params.id);
    const business = await loadBusiness(db, ref);
    await requireBusinessAdmin(req, business);
    const result = await db.transaction(async client => {
      await loadBusiness(client, ref, true);
      return change(client, business.id);
    });
    void events.publish(business.id, "catalogue");
    return result;
  }
  api.post("/admin/businesses/:id/categories", async (req, res) => {
    const name = string(object(req.body).name, "category name", 120, true);
    const category = await changeCategory(req, (client, businessId) => saveCategory(client, businessId, name, { createOnly: true }));
    res.status(201).json(category);
  });
  api.patch("/admin/businesses/:id/categories/:categoryId", async (req, res) => {
    const categoryId = id(req.params.categoryId, "category ID");
    const name = string(object(req.body).name, "category name", 120, true);
    res.json(await changeCategory(req, (client, businessId) => saveCategory(client, businessId, name, { categoryId })));
  });
  api.delete("/admin/businesses/:id/categories/:categoryId", async (req, res) => {
    const categoryId = id(req.params.categoryId, "category ID");
    await changeCategory(req, async (client, businessId) => {
      const deleted = await one(client, "DELETE FROM categories WHERE business_id = $1 AND id = $2 RETURNING id", [businessId, categoryId]);
      if (!deleted) throw new HttpError(404, "Category not found.");
    });
    res.sendStatus(204);
  });
  api.patch("/admin/businesses/:id", async (req, res) => {
    const business = await loadBusiness(db, businessRef(req.params.id));
    await requireBusinessAdmin(req, business);
    const body = object(req.body);
    const name = body.name == null ? null : string(body.name, "business name", 120, true);
    const open = body.isOpen == null ? null : bool(body.isOpen, "open flag");
    const accent = string(body.accent, "accent colour", 7);
    if (accent !== null && !/^#[a-f0-9]{6}$/i.test(accent)) invalid("Use a six-digit hex colour.");
    const stations = body.stations == null ? null : JSON.stringify(strings(body.stations, "station", 30, 80));
    if ([name, open, accent, stations].every((value) => value === null)) invalid("Supply a business field to update.");
    const result = await one(db, `UPDATE businesses SET name = COALESCE($1, name), is_open = COALESCE($2, is_open),
      accent = COALESCE($3, accent), stations = COALESCE($4, stations) WHERE id = $5 RETURNING *`,
    [name, open, accent, stations, business.id]);
    void events.publish(business.id, "business");
    res.json(businessView(result));
  });

  api.get("/events", async (req, res) => {
    const scope = choice(req.query.scope ?? "admin", ["admin", "public", "tracking"], "event scope");
    if (scope === "tracking") {
      const resource = choice(req.query.resource, ["orders", "requests"], "resource");
      const row = await trackedRecord(req, resource);
      return events.open(req, res, { scope, resource, businessId: row.business_id, recordId: row.id });
    }
    const business = await loadBusiness(db, businessRef(req.query.businessId, req.query.slug));
    const session = scope === "admin" && await requireBusinessAdmin(req, business);
    events.open(req, res, { scope, businessId: business.id, sessionRequest: session ? req : null });
  });

  async function list(customerId, table, kind) {
    const { rows } = await db.query(`SELECT * FROM ${table} WHERE business_id = $1 ORDER BY created_at DESC, id DESC`, [customerId]);
    return rows.map((row) => orderView(row, kind));
  }

  api.get("/admin/orders", async (req, res) => {
    const business = await loadBusiness(db, businessRef(req.query.businessId, req.query.slug));
    await requireBusinessAdmin(req, business);
    const [orders, requests] = await Promise.all([list(business.id, "orders", "order"), list(business.id, "requests", "request")]);
    res.json([...orders, ...requests].sort((a, b) => b.t - a.t));
  });
  api.get("/admin/requests", async (req, res) => {
    const business = await loadBusiness(db, businessRef(req.query.businessId, req.query.slug));
    await requireBusinessAdmin(req, business);
    res.json(await list(business.id, "requests", "request"));
  });

  api.post("/admin/orders", async (req, res) => {
    const body = object(req.body);
    const ref = businessRef(body.businessId);
    const business = await loadBusiness(db, ref);
    await requireBusinessAdmin(req, business);
    const submissionKey = string(body.submissionKey, "submission key", 64, true);
    if (!/^[a-f0-9]{64}$/.test(submissionKey)) invalid("Invalid submission key.");
    const keyHash = digest(submissionKey);
    const customer = customerFields({ ...body, locationLabel: body.locationLabel || "In person" });
    const notes = string(body.notes, "order notes", 2000);
    const station = string(body.station, "station", 80);
    const { row, created } = await db.transaction(async (client) => {
      const owner = await loadBusiness(client, ref, true);
      await requireBusinessAdmin(req, owner, client);
      const existing = await one(client, `SELECT * FROM orders WHERE business_id = $1
        AND checkout_hash = $2 AND tracking_hash IS NULL`, [owner.id, keyHash]);
      if (existing) return { row: existing, created: false };
      if (station && !businessStations(owner).includes(station)) invalid("Choose a station from this business.");
      const { lines, total } = await priceItems(client, owner.id, body.items, { reserve: true });
      const row = await one(client, `INSERT INTO orders (business_id, location_label, customer_name, customer_phone,
        items_json, total, station, notes, payment_source, checkout_hash)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'offline',$9) RETURNING *`,
      [owner.id, ...customer, JSON.stringify(lines), total, station || orderStation(owner, customer[0]), notes, keyHash]);
      return { row, created: true };
    });
    if (created) void events.publish(row.business_id, "orders", row.id);
    res.status(created ? 201 : 200).json(orderView(row, "order"));
  });

  const submissionLimit = rateLimit("checkout", 60);
  api.post("/storefronts/:slug/quote", submissionLimit, async (req, res) => {
    res.json(await storefrontQuote(db, req.params.slug, req.body));
  });
  api.post("/storefronts/:slug/orders", submissionLimit, async (req, res) => {
    const result = await storefrontOrder(db, req.params.slug, req.body);
    if (result.created) void events.publish(result.businessId, "orders", result.order.id);
    res.status(result.created ? 201 : 200).json(result.order);
  });
  api.post("/orders", submissionLimit, async (req, res) => {
    const body = object(req.body);
    const business = businessRef(body.businessId, body.businessSlug);
    const trackingToken = token();
    const customer = customerFields(body);
    const notes = string(body.details ?? body.notes, "order notes", 2000);
    const row = await db.transaction(async (client) => {
      const owner = await loadBusiness(client, business, true);
      requireOpen(owner);
      const { lines, total } = await priceItems(client, owner.id, body.items, { reserve: true });
      const payment = await resolvePayment(client, body, owner.id, total, config.demo);
      return one(client, `INSERT INTO orders (business_id, location_label, customer_name, customer_phone, items_json,
        total, station, payment_status, payment_method, payment_reference, notes, tracking_hash, payment_source)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`, [
        owner.id, ...customer, JSON.stringify(lines), total, orderStation(owner, customer[0]),
        payment.status, payment.method, payment.reference, notes, digest(trackingToken), payment.source,
      ]);
    });
    void events.publish(row.business_id, "orders", row.id);
    res.status(201).json({ ...trackingView(row, "order"), trackingToken });
  });
  api.post("/requests", submissionLimit, async (req, res) => {
    const body = object(req.body);
    const business = businessRef(body.businessId, body.businessSlug);
    const trackingToken = token();
    const customer = customerFields(body);
    const row = await db.transaction(async (client) => {
      const owner = await loadBusiness(client, business, true);
      requireOpen(owner);
      const request = await prepareRequest(client, body, owner, customer[0]);
      return one(client, `INSERT INTO requests (business_id, location_label, customer_name, customer_phone, service, details, station, total,
        items_json, tracking_hash, payment_source) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'offline') RETURNING *`,
      [owner.id, ...customer, request.title, request.details, request.station, request.total, JSON.stringify(request.lines), digest(trackingToken)]);
    });
    void events.publish(row.business_id, "requests", row.id);
    res.status(201).json({ ...trackingView(row, "request"), trackingToken });
  });

  for (const [table, kind] of [["orders", "order"], ["requests", "request"]]) {
    api.get(`/${table}/:id`, async (req, res) => res.json(trackingView(await trackedRecord(req, table), kind)));
    api.patch(`/${table}/:id/status`, async (req, res) => {
      const body = object(req.body);
      const status = body.status == null ? null : choice(body.status, statuses, "record status");
      const payment = body.paymentStatus == null ? null : choice(body.paymentStatus, ["paid", "unpaid", "pending", "failed"], "payment status");
      if (status === null && payment === null) invalid("Supply a status to update.");
      if (Object.hasOwn(body, "paymentMethod") || Object.hasOwn(body, "paymentReference")) invalid("Payment method and reference cannot be changed here.");
      const row = await db.transaction(async (client) => {
        const current = await managedRecord(req, client, table);
        if (status && status !== current.status && !orderTransitions[current.status]?.includes(status)) {
          throw new HttpError(409, "Move this order to its next stage.");
        }
        if (status === "cancelled" && current.status !== "cancelled" && table === "orders") {
          for (const item of json(current.items_json).sort((a, b) => a.id - b.id)) {
            if (!item.reservedStock) continue;
            await client.query("UPDATE items SET stock = stock + $1 WHERE business_id = $2 AND id = $3 AND stock IS NOT NULL",
              [item.quantity, current.business_id, item.id]);
          }
        }
        const markPaid = payment != null && payment !== current.payment_status;
        const offline = current.payment_source === "offline" ||
          (current.payment_source === "legacy" && /^(Pay later|Pay on |Cash|Included)/i.test(current.payment_method || ""));
        if (markPaid && !(offline && current.status !== "cancelled" && status !== "cancelled" &&
          current.payment_status === "unpaid" && payment === "paid")) {
          throw new HttpError(409, "Only unpaid offline records can be marked paid.");
        }
        return one(client, `UPDATE ${table} SET status = COALESCE($1, status),
          payment_status = CASE WHEN $2 THEN 'paid' ELSE payment_status END,
          payment_source = CASE WHEN $2 THEN 'offline_confirmed' ELSE payment_source END
          WHERE id = $3 AND business_id = $4 RETURNING *`, [status, markPaid, current.id, current.business_id]);
      });
      void events.publish(row.business_id, table, row.id);
      res.json(orderView(row, kind));
    });
  }

  api.post("/admin/items", async (req, res) => {
    const body = object(req.body);
    const ref = businessRef(body.businessId, body.businessSlug);
    const business = await loadBusiness(db, ref);
    await requireBusinessAdmin(req, business);
    const input = itemFields(body, true);
    const item = await db.transaction(async (client) => {
      await loadBusiness(client, ref, true);
      return writeItem(client, business.id, input);
    });
    void events.publish(business.id, "catalogue");
    res.status(201).json(item);
  });
  api.patch("/admin/items/:id", async (req, res) => {
    const input = itemFields(object(req.body), false);
    // For category edits, acquire the business lock before the item lock, as checkout does.
    const { item, businessId } = await db.transaction(async (client) => {
      const recordId = id(req.params.id);
      const session = await sessions.get(req, client);
      if (!session && !config.demo) throw new HttpError(401, "Log in to manage records.");
      const business = await one(client, `SELECT b.id FROM businesses b JOIN items i ON i.business_id = b.id
        WHERE i.id = $1 AND (b.id = $2 OR ($3 AND b.is_demo)) FOR UPDATE OF b`,
      [recordId, session?.business_id ?? null, config.demo && !session]);
      if (!business) missing();
      const current = await managedRecord(req, client, "items");
      return { item: await writeItem(client, business.id, input, current), businessId: business.id };
    });
    void events.publish(businessId, "catalogue");
    res.json(item);
  });
  api.delete("/admin/items/:id", async (req, res) => {
    const businessId = await db.transaction(async (client) => {
      const item = await managedRecord(req, client, "items");
      await client.query("DELETE FROM items WHERE id = $1 AND business_id = $2", [item.id, item.business_id]);
      return item.business_id;
    });
    void events.publish(businessId, "catalogue");
    res.sendStatus(204);
  });
  api.post("/payments/mock", submissionLimit, async (req, res) => {
    if (!config.demo) throw new HttpError(404, "Test payments are unavailable.");
    const body = object(req.body);
    const business = await loadBusiness(db, businessRef(body.businessId, body.businessSlug));
    res.json(await testPayment(db, body, business, config.demo));
  });

  app.use((_req, res) => res.status(404).json({ error: "Route not found." }));
  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message,
      ...(err.code === "STOREFRONT_CONFLICT" ? { code: err.code } : {}) });
    if (err.status === 413) return res.status(413).json({ error: "Request body is too large." });
    if (err.status === 415) return res.status(415).json({ error: "Unsupported request encoding." });
    if (err.status === 400) return res.status(400).json({ error: "Malformed request." });
    console.error("API error", err.code || err.name);
    return res.status(500).json({ error: "Server error." });
  });
  return { app, closeStreams: events.close };
}
