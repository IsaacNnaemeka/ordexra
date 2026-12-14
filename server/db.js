import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";

const serverDir = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(serverDir, "data");
fs.mkdirSync(dataDir, { recursive:true });
export const db = new Database(path.join(dataDir, "scanserve.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS businesses (
    id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
    type TEXT NOT NULL, initials TEXT, accent TEXT, is_open INTEGER DEFAULT 1,
    stations TEXT DEFAULT '[]', services TEXT DEFAULT '[]', created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS business_registrations (
    business_id INTEGER PRIMARY KEY REFERENCES businesses(id) ON DELETE CASCADE,
    request_id TEXT NOT NULL UNIQUE,
    business_type TEXT NOT NULL,
    owner_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS business_credentials (
    business_id INTEGER PRIMARY KEY REFERENCES business_registrations(business_id) ON DELETE CASCADE,
    password_hash TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS business_sessions (
    token_hash TEXT PRIMARY KEY,
    business_id INTEGER NOT NULL REFERENCES business_registrations(business_id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT, business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name TEXT NOT NULL, sort_order INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT, business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL, name TEXT NOT NULL, price INTEGER DEFAULT 0,
    image TEXT, stock INTEGER, is_sold INTEGER DEFAULT 0, addons TEXT DEFAULT '[]', details TEXT
  );
  CREATE TABLE IF NOT EXISTS tables_or_rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT, business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    label TEXT NOT NULL, code TEXT UNIQUE NOT NULL
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT, business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    location_label TEXT, customer_name TEXT, customer_phone TEXT, items_json TEXT NOT NULL,
    total INTEGER DEFAULT 0, station TEXT, status TEXT DEFAULT 'new', payment_status TEXT DEFAULT 'unpaid',
    payment_method TEXT DEFAULT 'Pay later', payment_reference TEXT, notes TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT, business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    location_label TEXT, customer_name TEXT, customer_phone TEXT, service TEXT NOT NULL, details TEXT,
    station TEXT, status TEXT DEFAULT 'new', payment_status TEXT DEFAULT 'unpaid', payment_method TEXT DEFAULT 'Pay later',
    total INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

export const json = (value, fallback = []) => {
  try { return JSON.parse(value ?? JSON.stringify(fallback)); } catch { return fallback; }
};

export function businessView(row) {
  if (!row) return null;
  const codes = db.prepare("SELECT id, label, code FROM tables_or_rooms WHERE business_id = ? ORDER BY id").all(row.id);
  return { id: row.id, slug: row.slug, name: row.name, type: row.type, initials: row.initials,
    accent: row.accent, isOpen: Boolean(row.is_open), stations: json(row.stations), services: json(row.services), codes };
}

export function catalogueView(businessId) {
  return db.prepare(`SELECT i.*, c.name cat FROM items i LEFT JOIN categories c ON c.id=i.category_id
    WHERE i.business_id=? ORDER BY c.sort_order, i.id`).all(businessId).map((item) => ({
      id: item.id, name: item.name, cat: item.cat || "Other", price: item.price, image: item.image,
      stock: item.stock, sold: Boolean(item.is_sold), addons: json(item.addons), details: item.details,
    }));
}

const itemLines = (raw) => json(raw).map((item) => typeof item === "string" ? item : `${item.quantity || 1}× ${item.name}`);
export function orderView(row, kind = "order") {
  if (!row) return null;
  return { id: row.id, businessId: row.business_id, loc: row.location_label || "Online QR",
    items: kind === "request" ? [row.service, row.details].filter(Boolean) : itemLines(row.items_json),
    station: row.station || "Counter", pay: row.payment_status, method: row.payment_method,
    status: row.status, total: row.total || 0, t: Date.parse(`${row.created_at}Z`) || Date.now(), kind,
    customerName: row.customer_name, customerPhone: row.customer_phone, paymentReference: row.payment_reference,
    details: row.notes || row.details || "",
  };
}

export const getBusiness = (slug) => db.prepare("SELECT * FROM businesses WHERE slug=?").get(slug);
export const getBusinessById = (id) => db.prepare("SELECT * FROM businesses WHERE id=?").get(id);
