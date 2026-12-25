import { appendFile } from "node:fs/promises";
import { digest, hashPassword, token } from "./auth.js";
import { one } from "./db.js";
import { HttpError, invalid } from "./validation.js";

const resetMinutes = 30;
const invalidLink = "This reset link has expired or already been used. Request a new link.";

export function recoveryDelivery(config) {
  const { origin, outbox, resendKey, from } = config.passwordRecovery ?? {};
  if (!origin || (!outbox && !resendKey)) return null;
  return {
    origin,
    async send(message) {
      if (outbox) {
        await appendFile(outbox, JSON.stringify(message) + "\n", { mode: 0o600 });
        return;
      }
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [message.to], subject: message.subject, text: message.text }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error(`Password recovery delivery returned HTTP ${response.status}`);
    },
  };
}

export async function sendResetLinks(db, delivery, email) {
  const pending = await db.transaction(async (client) => {
    const allowed = await one(client, `INSERT INTO rate_limits (bucket, attempts, expires_at)
      VALUES ($1, 1, now() + interval '3 minutes')
      ON CONFLICT (bucket) DO UPDATE SET expires_at = EXCLUDED.expires_at
      WHERE rate_limits.expires_at <= now() RETURNING bucket`, [digest(`recovery-email:${email}`)]);
    if (!allowed) return [];
    const { rows } = await client.query(`SELECT c.business_id, b.name
      FROM business_credentials c JOIN business_registrations r ON r.business_id = c.business_id
      JOIN businesses b ON b.id = c.business_id WHERE r.email = $1 ORDER BY c.business_id`, [email]);
    const links = [];
    for (const account of rows) {
      const secret = token();
      const tokenHash = digest(secret);
      await client.query(`INSERT INTO password_reset_tokens (business_id, token_hash, expires_at)
        VALUES ($1, $2, now() + $3 * interval '1 minute')
        ON CONFLICT (business_id) DO UPDATE SET token_hash = EXCLUDED.token_hash, expires_at = EXCLUDED.expires_at`,
      [account.business_id, tokenHash, resetMinutes]);
      const url = new URL("/reset-password", delivery.origin);
      url.hash = new URLSearchParams({ token: secret }).toString();
      links.push({ tokenHash, line: `${account.name.replace(/[\r\n]/g, " ")}\n${url.href}` });
    }
    return links;
  });

  if (!pending.length) return;
  try {
    await delivery.send({
      to: email,
      subject: "Reset your Ordexra password",
      text: [
        "Use the link for your business to choose a new Ordexra password.",
        ...pending.map(link => link.line),
        `These links expire in ${resetMinutes} minutes and can be used once. If you did not request this, you can ignore this email.`,
      ].join("\n\n"),
    });
  } catch (error) {
    await db.query("DELETE FROM password_reset_tokens WHERE token_hash = ANY($1::text[])",
      [pending.map(link => link.tokenHash)]);
    throw error;
  }
}

async function liveToken(db, secret) {
  if (typeof secret !== "string" || !/^[a-f0-9]{64}$/.test(secret)) throw new HttpError(400, invalidLink);
  const hash = digest(secret);
  const record = await one(db, "SELECT business_id FROM password_reset_tokens WHERE token_hash = $1 AND expires_at > now()", [hash]);
  if (!record) throw new HttpError(400, invalidLink);
  return { hash, businessId: record.business_id };
}

export async function checkResetToken(db, secret) {
  await liveToken(db, secret);
}

export async function resetPassword(db, secret, password) {
  if (typeof password !== "string" || password.length < 12 || password.length > 128) invalid("Choose a password between 12 and 128 characters.");
  const { hash, businessId } = await liveToken(db, secret);
  const passwordHash = await hashPassword(password);

  await db.transaction(async (client) => {
    await client.query("SELECT business_id FROM business_credentials WHERE business_id = $1 FOR UPDATE", [businessId]);
    const consumed = await one(client, `DELETE FROM password_reset_tokens WHERE business_id = $1
      AND token_hash = $2 AND expires_at > now() RETURNING business_id`, [businessId, hash]);
    if (!consumed) throw new HttpError(400, invalidLink);
    await client.query("UPDATE business_credentials SET password_hash = $1 WHERE business_id = $2", [passwordHash, businessId]);
    await client.query("DELETE FROM business_sessions WHERE business_id = $1", [businessId]);
  });
}
