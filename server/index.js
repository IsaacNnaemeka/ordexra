import { createApp } from "./app.js";
import { loadEnvironment, readConfig } from "./config.js";
import { checkSchema } from "./migrate.js";
import { connectPostgres } from "./postgres.js";

loadEnvironment();
const config = readConfig();
const db = connectPostgres();
try {
  await checkSchema(db);
} catch (error) {
  await db.close();
  throw error;
}
const { app, closeStreams } = createApp(db, config);
const host = config.production ? "0.0.0.0" : "127.0.0.1";
const server = app.listen(config.port, host, () => console.log(`Ordexra API listening on ${host}:${config.port}`));

async function expireRecords() {
  try {
    await db.query("DELETE FROM business_sessions WHERE expires_at <= $1", [Date.now()]);
    await db.query("DELETE FROM password_reset_tokens WHERE expires_at <= now()");
    await db.query("DELETE FROM rate_limits WHERE expires_at <= now()");
    await db.query("DELETE FROM test_payments WHERE expires_at <= now()");
  } catch (error) {
    console.error("Maintenance query failed", error.code || error.name);
  }
}

void expireRecords();
const maintenance = setInterval(expireRecords, 15 * 60_000);
function shutdown() {
  clearInterval(maintenance);
  closeStreams();
  const deadline = setTimeout(() => server.closeAllConnections(), 10_000);
  deadline.unref();
  server.close(async () => {
    await db.close();
    clearTimeout(deadline);
  });
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
