import { loadEnvFile } from "node:process";

export function loadEnvironment() {
  try {
    loadEnvFile();
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

export function readConfig(env = process.env) {
  const production = env.NODE_ENV === "production";
  const demo = !production && env.ENABLE_LOCAL_DEMOS === "true";
  const port = Number(env.PORT || 3001);
  const trustProxy = Number(env.TRUST_PROXY_HOPS || 0);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  if (!Number.isInteger(trustProxy) || trustProxy < 0 || trustProxy > 3) throw new Error("Invalid TRUST_PROXY_HOPS");
  const origins = (env.FRONTEND_ORIGINS || (production ? "" : "http://localhost:5173,http://127.0.0.1:5173"))
    .split(",").map((origin) => origin.trim()).filter(Boolean);
  for (const origin of origins) {
    const url = new URL(origin);
    if (url.origin !== origin || !["https:", "http:"].includes(url.protocol) || (production && url.protocol !== "https:")) {
      throw new Error("FRONTEND_ORIGINS must contain exact origins (HTTPS in production)");
    }
  }
  if (production && !origins.length) throw new Error("FRONTEND_ORIGINS is required in production");
  const recoveryOrigin = env.PASSWORD_RESET_ORIGIN || (production ? "" : origins[0]);
  const outbox = env.PASSWORD_RESET_OUTBOX;
  const resendKey = env.RESEND_API_KEY;
  const from = env.PASSWORD_RESET_FROM;
  if (outbox && (production || resendKey)) throw new Error("PASSWORD_RESET_OUTBOX is for local testing only");
  if ((resendKey || outbox) && !origins.includes(recoveryOrigin)) throw new Error("PASSWORD_RESET_ORIGIN must be in FRONTEND_ORIGINS");
  if (resendKey && (!from || !recoveryOrigin?.startsWith("https://"))) throw new Error("Email delivery requires PASSWORD_RESET_FROM and an HTTPS PASSWORD_RESET_ORIGIN");
  return { production, demo, origins, port, trustProxy, passwordRecovery: { origin: recoveryOrigin, outbox, resendKey, from } };
}
