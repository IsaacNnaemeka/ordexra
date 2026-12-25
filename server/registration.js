import { hashPassword, verifyPassword } from "./auth.js";
import { one } from "./db.js";
import { HttpError, invalid, string } from "./validation.js";

const types = new Map([
  ["Food and drink", "restaurant"], ["Shop or retail", "retail"], ["Salon or spa", "service"],
  ["Hotel or stays", "hotel"], ["Services or repairs", "service"], ["Events or other", "service"],
]);
const stations = {
  restaurant: ["Kitchen", "Bar", "Counter"], retail: ["Online", "Packing"],
  hotel: ["Front desk", "Kitchen", "Housekeeping"], service: ["Counter"],
};

export function emailAddress(value) {
  const email = string(value, "email address", 254, true).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid("Enter a valid email address.");
  return email;
}

export async function register(db, body) {
  const requestId = string(body.requestId, "registration ID", 32, true)?.toLowerCase();
  const businessType = string(body.businessType, "business type", 50, true);
  if (!/^[a-f0-9]{32}$/.test(requestId) || !types.has(businessType)) invalid("Invalid business registration.");
  const type = types.get(businessType);
  const name = string(body.name, "business name", 120, true);
  const ownerName = string(body.ownerName, "owner name", 120, true);
  const email = emailAddress(body.email);
  const phone = string(body.phone, "phone number", 30, true).replace(/[\s().-]/g, "");
  if (!/^\+234\d{7,12}$/.test(phone)) invalid("Enter a valid Nigerian phone number.");
  const { password } = body;
  if (typeof password !== "string" || password.length < 12 || password.length > 128) invalid("Choose a password between 12 and 128 characters.");
  const passwordHash = await hashPassword(password);

  const result = await db.transaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(61837002)");
    const existing = await one(client, `SELECT r.*, b.name, b.slug, b.type, b.id, c.password_hash
      FROM business_registrations r JOIN businesses b ON b.id = r.business_id
      LEFT JOIN business_credentials c ON c.business_id = b.id WHERE r.request_id = $1`, [requestId]);
    if (existing) {
      if (existing.name !== name || existing.business_type !== businessType || existing.owner_name !== ownerName ||
        existing.email !== email || existing.phone !== phone) throw new HttpError(409, "Registration could not be retried. Start a new registration.");
      return existing;
    }
    const slugBase = name.normalize("NFKD").toLowerCase().replace(/\p{Mark}/gu, "").replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "").slice(0, 70).replace(/-$/, "") || "business";
    let slug = slugBase;
    for (let suffix = 2; await one(client, "SELECT 1 FROM businesses WHERE slug = $1", [slug]); suffix++) slug = `${slugBase}-${suffix}`;
    const initials = name.split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase();
    const business = await one(client, `INSERT INTO businesses (slug, name, type, initials, accent, stations)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, slug, type`, [slug, name, type, initials, "#184a39", JSON.stringify(stations[type])]);
    await client.query(`INSERT INTO business_registrations (business_id, request_id, business_type, owner_name, email, phone)
      VALUES ($1, $2, $3, $4, $5, $6)`, [business.id, requestId, businessType, ownerName, email, phone]);
    await client.query("INSERT INTO business_credentials VALUES ($1, $2)", [business.id, passwordHash]);
    await client.query("INSERT INTO tables_or_rooms (business_id, label, code) VALUES ($1, $2, $3)", [business.id, "General", `${slug}-1`]);
    return { ...business, password_hash: passwordHash, created: true };
  });
  if (!result.created && !await verifyPassword(password, result.password_hash)) {
    throw new HttpError(409, "Registration could not be retried. Start a new registration.");
  }
  return result;
}
