import express from "express";
import cors from "cors";
import { randomUUID } from "node:crypto";
import { db, businessView, catalogueView, getBusiness, getBusinessById, orderView } from "./db.js";
import { allowBusinessAdmin, endSession, findOwner, hashPassword, startSession, verifyPassword } from "./auth.js";
import "./seed.js";

const app = express();
const port = Number(process.env.PORT || 3001);
app.use(cors());
app.use(express.json());

const clients = new Set();
const emit = (businessId, resource = "business") => clients.forEach((client) => {
  if (!client.businessId || Number(client.businessId) === Number(businessId)) client.res.write(`event: update\ndata: ${JSON.stringify({ businessId:Number(businessId), resource, at:Date.now() })}\n\n`);
});
const requireBusiness = (value) => getBusiness(value) || getBusinessById(value);
const loginAttempts = new Map();
const loginWindow = 60_000;

const registrationTypes = new Map([
  ["Food and drink", "restaurant"],
  ["Shop or retail", "retail"],
  ["Salon or spa", "service"],
  ["Hotel or stays", "hotel"],
  ["Services or repairs", "service"],
  ["Events or other", "service"],
]);
const defaultStations = {
  restaurant: ["Kitchen", "Bar", "Counter"],
  retail: ["Online", "Packing"],
  hotel: ["Front desk", "Kitchen", "Housekeeping"],
  service: ["Counter"],
};

const registerBusiness = db.transaction(({ requestId, businessType, name, ownerName, email, phone, passwordHash }) => {
  const existing = db.prepare(`SELECT r.*, b.name, b.slug, b.type FROM business_registrations r
    JOIN businesses b ON b.id = r.business_id WHERE r.request_id = ?`).get(requestId);
  if (existing) {
    if (existing.name !== name || existing.business_type !== businessType || existing.owner_name !== ownerName || existing.email !== email || existing.phone !== phone) return null;
    return { created: false, businessId: existing.business_id, slug: existing.slug, type: existing.type };
  }

  const type = registrationTypes.get(businessType);
  const slugBase = name.normalize("NFKD").toLowerCase().replace(/\p{Mark}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70).replace(/-$/, "") || "business";
  let slug = slugBase;
  for (let suffix = 2; getBusiness(slug); suffix++) slug = `${slugBase}-${suffix}`;

  const initials = name.split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase();
  const { lastInsertRowid: businessId } = db.prepare(`INSERT INTO businesses
    (slug, name, type, initials, accent, stations) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(slug, name, type, initials, "#184a39", JSON.stringify(defaultStations[type]));
  db.prepare(`INSERT INTO business_registrations (business_id, request_id, business_type, owner_name, email, phone)
    VALUES (?, ?, ?, ?, ?, ?)`).run(businessId, requestId, businessType, ownerName, email, phone);
  db.prepare("INSERT INTO business_credentials (business_id, password_hash) VALUES (?, ?)").run(businessId, passwordHash);
  db.prepare("INSERT INTO tables_or_rooms (business_id,label,code) VALUES (?, ?, ?)").run(businessId, "General", `${slug}-1`);
  return { created: true, businessId, slug, type };
});

app.post("/api/auth/login", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const now = Date.now();
  for (const [ip, attempt] of loginAttempts) {
    if (attempt.until <= now) loginAttempts.delete(ip);
  }
  const attempt = loginAttempts.get(req.ip) ?? { count: 0, until: now + loginWindow };
  if (++attempt.count > 10) {
    return res.set("Retry-After", String(Math.ceil((attempt.until - now) / 1000)))
      .status(429).json({ error: "Too many login attempts. Try again in a minute." });
  }
  loginAttempts.set(req.ip, attempt);

  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || email.length > 254 || typeof password !== "string" || !password || password.length > 128) {
    return res.status(400).json({ error: "Enter your email and password." });
  }
  const business = await findOwner(email.trim().toLowerCase(), password);
  if (!business) return res.status(401).json({ error: "Email or password is incorrect." });
  startSession(req, res, business.id);
  res.json({ slug: business.slug, type: business.type });
});
app.post("/api/auth/logout", (req, res) => {
  endSession(req, res);
  res.sendStatus(204);
});

app.get("/api/health", (_req,res) => res.json({ok:true,database:"sqlite"}));
app.get("/api/events", (req,res) => {
  res.set({"Content-Type":"text/event-stream","Cache-Control":"no-cache","Connection":"keep-alive"}); res.flushHeaders();
  const client = {res,businessId:req.query.businessId}; clients.add(client); res.write(`data: ${JSON.stringify({connected:true})}\n\n`);
  const heartbeat = setInterval(() => res.write(": ping\n\n"), 20000);
  req.on("close", () => { clearInterval(heartbeat); clients.delete(client); });
});
app.get("/api/businesses/:slug", (req,res) => { const row=getBusiness(req.params.slug); row ? res.json(businessView(row)) : res.status(404).json({error:"Business not found"}); });
app.post("/api/businesses", async (req, res) => {
  const field = (key) => typeof req.body?.[key] === "string" ? req.body[key].trim() : "";
  const requestId = field("requestId");
  const businessType = field("businessType");
  const name = field("name");
  const ownerName = field("ownerName");
  const email = field("email").toLowerCase();
  const phone = field("phone").replace(/[\s().-]/g, "");
  const password = req.body?.password;

  if (!/^[a-f0-9]{32}$/i.test(requestId) || !registrationTypes.has(businessType) || !name || name.length > 120 || !ownerName || ownerName.length > 120) {
    return res.status(400).json({ error: "Choose a business type and enter a business name and owner name of up to 120 characters each." });
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\+234\d{7,12}$/.test(phone)) {
    return res.status(400).json({ error: "Enter a valid email address and phone number." });
  }
  if (typeof password !== "string" || password.length < 12 || password.length > 128) {
    return res.status(400).json({ error: "Choose a password between 12 and 128 characters." });
  }
  const passwordHash = await hashPassword(password);
  const result = registerBusiness.immediate({ requestId, businessType, name, ownerName, email, phone, passwordHash });
  if (!result) return res.status(409).json({ error: "This registration request was already used for different details." });
  const { created, businessId, slug, type } = result;
  if (!created) {
    const credentials = db.prepare("SELECT password_hash FROM business_credentials WHERE business_id = ?").get(businessId);
    if (!await verifyPassword(password, credentials?.password_hash)) {
      return res.status(409).json({ error: "This registration request has already been used." });
    }
  }
  startSession(req, res, businessId);
  return res.status(created ? 201 : 200).json({ slug, type });
});
app.get("/api/businesses/:slug/catalogue", (req,res) => { const row=getBusiness(req.params.slug); row ? res.json(catalogueView(row.id)) : res.status(404).json({error:"Business not found"}); });
app.patch("/api/admin/businesses/:id", (req,res) => {
  const row=getBusinessById(req.params.id); if(!row) return res.status(404).json({error:"Business not found"});
  if (!allowBusinessAdmin(req, res, row.id)) return;
  const {name,isOpen,accent,stations}=req.body; db.prepare(`UPDATE businesses SET name=COALESCE(?,name), is_open=COALESCE(?,is_open), accent=COALESCE(?,accent), stations=COALESCE(?,stations) WHERE id=?`).run(name??null,isOpen==null?null:Number(isOpen),accent??null,stations?JSON.stringify(stations):null,row.id);
  emit(row.id,"business"); res.json(businessView(getBusinessById(row.id)));
});
app.get("/api/admin/orders", (req,res) => {
  const business=requireBusiness(req.query.businessId || req.query.slug); if(!business) return res.status(404).json({error:"Business not found"});
  if (!allowBusinessAdmin(req, res, business.id)) return;
  const orders=db.prepare("SELECT * FROM orders WHERE business_id=? ORDER BY datetime(created_at) DESC").all(business.id).map((r)=>orderView(r));
  const requests=db.prepare("SELECT * FROM requests WHERE business_id=? ORDER BY datetime(created_at) DESC").all(business.id).map((r)=>orderView(r,"request"));
  res.json([...orders,...requests].sort((a,b)=>b.t-a.t));
});
app.get("/api/admin/requests", (req,res) => {
  const business=requireBusiness(req.query.businessId || req.query.slug); if(!business) return res.status(404).json({error:"Business not found"});
  if (!allowBusinessAdmin(req, res, business.id)) return;
  res.json(db.prepare("SELECT * FROM requests WHERE business_id=? ORDER BY datetime(created_at) DESC").all(business.id).map((row)=>orderView(row,"request")));
});
app.post("/api/orders", (req,res) => {
  const business=requireBusiness(req.body.businessSlug || req.body.businessId); if(!business) return res.status(404).json({error:"Business not found"});
  const b=req.body, result=db.prepare(`INSERT INTO orders (business_id,location_label,customer_name,customer_phone,items_json,total,station,status,payment_status,payment_method,payment_reference,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(business.id,b.locationLabel||b.loc||"Online QR",b.customerName||b.customer?.name||null,b.customerPhone||b.customer?.phone||null,JSON.stringify(b.items||[]),b.total||0,b.station||"Counter",b.status||"new",b.paymentStatus||b.pay||"unpaid",b.paymentMethod||b.method||"Pay later",b.paymentReference||null,b.details||b.notes||null);
  const order=db.prepare("SELECT * FROM orders WHERE id=?").get(result.lastInsertRowid); emit(business.id,"orders"); res.status(201).json(orderView(order));
});
app.get("/api/orders/:id", (req,res) => {
  const order=db.prepare("SELECT * FROM orders WHERE id=?").get(req.params.id); if(order) return res.json(orderView(order));
  const request=db.prepare("SELECT * FROM requests WHERE id=?").get(req.params.id); request ? res.json(orderView(request,"request")) : res.status(404).json({error:"Record not found"});
});
app.get("/api/requests/:id", (req,res) => { const row=db.prepare("SELECT * FROM requests WHERE id=?").get(req.params.id); row ? res.json(orderView(row,"request")) : res.status(404).json({error:"Request not found"}); });
app.patch("/api/orders/:id/status", (req,res) => {
  const row=db.prepare("SELECT * FROM orders WHERE id=?").get(req.params.id); if(!row) return res.status(404).json({error:"Order not found"});
  if (!allowBusinessAdmin(req, res, row.business_id)) return;
  db.prepare("UPDATE orders SET status=COALESCE(?,status), payment_status=COALESCE(?,payment_status), payment_method=COALESCE(?,payment_method), payment_reference=COALESCE(?,payment_reference) WHERE id=?").run(req.body.status??null,req.body.paymentStatus??null,req.body.paymentMethod??null,req.body.paymentReference??null,row.id);
  emit(row.business_id,"orders"); res.json(orderView(db.prepare("SELECT * FROM orders WHERE id=?").get(row.id)));
});
app.post("/api/requests", (req,res) => {
  const business=requireBusiness(req.body.businessSlug || req.body.businessId); if(!business) return res.status(404).json({error:"Business not found"}); const b=req.body;
  const result=db.prepare(`INSERT INTO requests (business_id,location_label,customer_name,customer_phone,service,details,station,status,payment_status,payment_method,total) VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(business.id,b.locationLabel||b.loc||"Online QR",b.customerName||b.customer?.name||null,b.customerPhone||b.customer?.phone||null,b.service||b.items?.[0]?.name||b.items?.[0]||"Customer request",b.details||b.notes||"",b.station||"Front desk",b.status||"new",b.paymentStatus||"unpaid",b.paymentMethod||"Pay later",b.total||0);
  const row=db.prepare("SELECT * FROM requests WHERE id=?").get(result.lastInsertRowid); emit(business.id,"requests"); res.status(201).json(orderView(row,"request"));
});
app.patch("/api/requests/:id/status", (req,res) => {
  const row=db.prepare("SELECT * FROM requests WHERE id=?").get(req.params.id); if(!row) return res.status(404).json({error:"Request not found"});
  if (!allowBusinessAdmin(req, res, row.business_id)) return;
  db.prepare("UPDATE requests SET status=COALESCE(?,status), payment_status=COALESCE(?,payment_status) WHERE id=?").run(req.body.status??null,req.body.paymentStatus??null,row.id); emit(row.business_id,"requests"); res.json(orderView(db.prepare("SELECT * FROM requests WHERE id=?").get(row.id),"request"));
});
app.post("/api/admin/items", (req,res) => {
  const b=requireBusiness(req.body.businessId||req.body.businessSlug); if(!b) return res.status(404).json({error:"Business not found"});
  if (!allowBusinessAdmin(req, res, b.id)) return;
  let category=db.prepare("SELECT id FROM categories WHERE business_id=? AND name=?").get(b.id,req.body.cat||"Other"); if(!category) category={id:Number(db.prepare("INSERT INTO categories (business_id,name) VALUES (?,?)").run(b.id,req.body.cat||"Other").lastInsertRowid)};
  const result=db.prepare("INSERT INTO items (business_id,category_id,name,price,image,stock,is_sold,addons,details) VALUES (?,?,?,?,?,?,?,?,?)").run(b.id,category.id,req.body.name,req.body.price||0,req.body.image||null,req.body.stock??null,Number(Boolean(req.body.sold)),JSON.stringify(req.body.addons||[]),req.body.details||null); emit(b.id,"catalogue"); res.status(201).json(catalogueView(b.id).find(i=>i.id===Number(result.lastInsertRowid)));
});
app.patch("/api/admin/items/:id", (req,res) => { const row=db.prepare("SELECT * FROM items WHERE id=?").get(req.params.id); if(!row)return res.status(404).json({error:"Item not found"}); if (!allowBusinessAdmin(req, res, row.business_id)) return; const b=req.body; db.prepare("UPDATE items SET name=COALESCE(?,name),price=COALESCE(?,price),image=COALESCE(?,image),stock=COALESCE(?,stock),is_sold=COALESCE(?,is_sold),addons=COALESCE(?,addons),details=COALESCE(?,details) WHERE id=?").run(b.name??null,b.price??null,b.image??null,b.stock??null,b.sold==null?null:Number(b.sold),b.addons?JSON.stringify(b.addons):null,b.details??null,row.id); emit(row.business_id,"catalogue"); res.json(catalogueView(row.business_id).find(i=>i.id===row.id)); });
app.delete("/api/admin/items/:id", (req,res) => { const row=db.prepare("SELECT * FROM items WHERE id=?").get(req.params.id); if(!row)return res.status(404).json({error:"Item not found"}); if (!allowBusinessAdmin(req, res, row.business_id)) return; db.prepare("DELETE FROM items WHERE id=?").run(row.id); emit(row.business_id,"catalogue"); res.status(204).end(); });
app.post("/api/payments/mock", (req,res) => { const outcome=req.body.outcome||"success"; const status=outcome==="success"?"paid":outcome==="pending"?"pending":"failed"; res.json({status,reference:`TEST-${randomUUID().slice(0,8).toUpperCase()}`,message:`Test payment ${status}`}); });
app.use((err,_req,res,_next) => { console.error(err); res.status(500).json({error:"Server error",details:err.message}); });
app.listen(port, "0.0.0.0", () => console.log(`ScanServe API running at http://localhost:${port}`));
