import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { db } from "./db.js";

const deriveKey = promisify(scrypt);
const params = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const lifetime = 7 * 24 * 60 * 60 * 1000;
const cookieName = "ordexra_session";
const digest = (token) => createHash("sha256").update(token).digest("hex");

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = await deriveKey(password, salt, 64, params);
  return `scrypt$${params.N}$${params.r}$${params.p}$${salt}$${hash.toString("hex")}`;
}

export async function findOwner(email, password) {
  const candidates = db.prepare(`
    SELECT b.id, b.slug, b.type, c.password_hash
    FROM business_registrations r
    JOIN business_credentials c ON c.business_id = r.business_id
    JOIN businesses b ON b.id = r.business_id
    WHERE r.email = ? ORDER BY b.id DESC
  `).all(email);
  for (const candidate of candidates) {
    if (await verifyPassword(password, candidate.password_hash)) return candidate;
  }
  if (!candidates.length) await deriveKey(password, "ordexra-invalid-owner", 64, params);
  return null;
}

export async function verifyPassword(password, storedHash) {
  if (!storedHash) return false;
  const [, N, r, p, salt, hash] = storedHash.split("$");
  const expected = Buffer.from(hash, "hex");
  const actual = await deriveKey(password, salt, expected.length, { N: Number(N), r: Number(r), p: Number(p), maxmem: params.maxmem });
  return timingSafeEqual(actual, expected);
}

function tokenHash(req) {
  const token = (req.headers.cookie ?? "").match(/(?:^|;\s*)ordexra_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  return token ? digest(token) : null;
}

function cookieOptions(req) {
  return { httpOnly: true, sameSite: "lax", secure: req.secure || process.env.NODE_ENV === "production", path: "/" };
}

export function endSession(req, res) {
  db.prepare("DELETE FROM business_sessions WHERE token_hash = ?").run(tokenHash(req));
  res.clearCookie(cookieName, cookieOptions(req));
}

export function startSession(req, res, businessId) {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  db.prepare("DELETE FROM business_sessions WHERE expires_at <= ? OR token_hash = ?").run(now, tokenHash(req));
  db.prepare("INSERT INTO business_sessions VALUES (?, ?, ?)").run(digest(token), businessId, now + lifetime);
  res.cookie(cookieName, token, { ...cookieOptions(req), maxAge: lifetime });
}

export function allowBusinessAdmin(req, res, businessId) {
  // Seeded demo businesses have no registration and retain their public workflow.
  const registered = db.prepare("SELECT 1 FROM business_registrations WHERE business_id = ?").get(businessId);
  if (!registered) return true;

  const session = db.prepare("SELECT business_id FROM business_sessions WHERE token_hash = ? AND expires_at > ?")
    .get(tokenHash(req), Date.now());
  if (session?.business_id === businessId) return true;
  const error = session ? "This dashboard belongs to another business." : "Log in to open this business dashboard.";
  res.status(session ? 403 : 401).json({ error });
  return false;
}
