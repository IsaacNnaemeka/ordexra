import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { one } from "./db.js";
import { HttpError } from "./validation.js";

const deriveKey = promisify(scrypt);
const params = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const lifetime = 7 * 24 * 60 * 60 * 1000;
export const token = () => randomBytes(32).toString("hex");
export const digest = (value) => createHash("sha256").update(value).digest("hex");

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = await deriveKey(password, salt, 64, params);
  return `scrypt$${params.N}$${params.r}$${params.p}$${salt}$${hash.toString("hex")}`;
}

export async function verifyPassword(password, storedHash) {
  const match = /^scrypt\$32768\$8\$3\$([a-f0-9]{32})\$([a-f0-9]{128})$/.exec(storedHash || "");
  const actual = await deriveKey(password, match?.[1] || "ordexra-invalid-owner", 64, params);
  return Boolean(match && timingSafeEqual(actual, Buffer.from(match[2], "hex")));
}

export async function findOwner(db, email, password) {
  const { rows } = await db.query(`SELECT b.id, b.slug, b.type, c.password_hash
    FROM business_registrations r JOIN business_credentials c ON c.business_id = r.business_id
    JOIN businesses b ON b.id = r.business_id WHERE r.email = $1 ORDER BY b.id DESC`, [email]);
  for (const candidate of rows) {
    if (await verifyPassword(password, candidate.password_hash)) return candidate;
  }
  if (!rows.length) await verifyPassword(password);
  return null;
}

export function sessionManager(db, production) {
  const cookie = production ? "__Host-ordexra_session" : "ordexra_session";
  const options = { httpOnly: true, sameSite: "lax", secure: production, path: "/" };

  const sessionHash = (req) => {
    const value = req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${cookie}=([a-f0-9]{64})(?:;|$)`))?.[1];
    return value ? digest(value) : null;
  };

  return {
    async start(req, res, businessId, expectedPasswordHash) {
      const value = token();
      const expires = Date.now() + lifetime;
      await db.transaction(async (client) => {
        const credential = await one(client, "SELECT password_hash FROM business_credentials WHERE business_id = $1 FOR UPDATE", [businessId]);
        if (!credential || credential.password_hash !== expectedPasswordHash) {
          throw new HttpError(401, "Your credentials changed. Log in with your current password.");
        }
        await client.query("DELETE FROM business_sessions WHERE token_hash = $1", [sessionHash(req)]);
        await client.query("INSERT INTO business_sessions VALUES ($1, $2, $3)", [digest(value), businessId, expires]);
      });
      res.cookie(cookie, value, { ...options, maxAge: lifetime });
    },
    async end(req, res) {
      await db.query("DELETE FROM business_sessions WHERE token_hash = $1", [sessionHash(req)]);
      res.clearCookie(cookie, options);
    },
    get(req, client = db) {
      const hash = sessionHash(req);
      return hash && one(client, "SELECT business_id FROM business_sessions WHERE token_hash = $1 AND expires_at > $2", [hash, Date.now()]);
    },
  };
}
