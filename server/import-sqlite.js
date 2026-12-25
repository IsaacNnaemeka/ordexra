import Database from "better-sqlite3";
import { pathToFileURL } from "node:url";
import { loadEnvironment } from "./config.js";
import { connectPostgres } from "./postgres.js";
import { checkSchema } from "./migrate.js";

const tables = {
  businesses: "id slug name type initials accent is_open stations services created_at",
  business_registrations: "business_id request_id business_type owner_name email phone",
  business_credentials: "business_id password_hash",
  categories: "id business_id name sort_order",
  items: "id business_id category_id name price image stock is_sold addons details",
  tables_or_rooms: "id business_id label code",
  orders: "id business_id location_label customer_name customer_phone items_json total station status payment_status payment_method payment_reference notes created_at",
  requests: "id business_id location_label customer_name customer_phone service details station status payment_status payment_method total created_at",
};
const sampleSlugs = ["mama-put-kitchen", "azure-palm-hotel", "mode-and-co", "june-hair-studio"];

export async function importSqlite(db, sourcePath, { verifyOnly = false } = {}) {
  await checkSchema(db);
  const source = new Database(sourcePath, { readonly: true, fileMustExist: true });
  try {
    source.exec("BEGIN");
    if (source.pragma("quick_check", { simple: true }) !== "ok" || source.pragma("foreign_key_check").length) {
      throw new Error("SQLite integrity check failed. Repair a copy before importing.");
    }
    const counts = {};
    await db.transaction(async (client) => {
      await client.query("SELECT pg_advisory_xact_lock(61837001)");
      await client.query("LOCK TABLE " + Object.keys(tables).join(", ") + " IN ACCESS EXCLUSIVE MODE");
      for (const [table, keys] of Object.entries(tables)) {
        const columns = keys.split(" ");
        const columnList = columns.join(", ");
        const result = await client.query(`SELECT count(*)::integer AS count FROM ${table}`);
        if (result.rows[0].count !== 0) throw new Error("Import requires an empty PostgreSQL database");
        const hasTable = source.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table);
        if (!hasTable && !["business_registrations", "business_credentials"].includes(table)) {
          throw new Error(`Missing source table: ${table}`);
        }
        let count = 0;
        if (hasTable) {
          const placeholders = columns.map((_, index) => `$${index + 1}`).join(", ");
          for (const row of source.prepare(`SELECT ${columnList} FROM ${table}`).iterate()) {
            await client.query(`INSERT INTO ${table} (${columnList}) VALUES (${placeholders})`, columns.map((key) => row[key]));
            count++;
          }
        }
        const imported = await client.query(`SELECT count(*)::integer AS count FROM ${table}`);
        if (imported.rows[0].count !== count) throw new Error(`Row count mismatch for ${table}`);
        counts[table] = count;
        if (columns[0] === "id") {
          const highWater = source.prepare("SELECT seq FROM sqlite_sequence WHERE name = ?").get(table)?.seq || 0;
          const maxId = (await client.query(`SELECT COALESCE(max(id), 0) AS id FROM ${table}`)).rows[0].id;
          // ALTER SEQUENCE RESTART rolls back with verification and failed imports.
          const nextId = Math.max(highWater, maxId) + 1;
          if (!Number.isSafeInteger(nextId) || nextId > 2147483647) throw new Error(`ID capacity exceeded in ${table}`);
          await client.query(`ALTER TABLE ${table} ALTER COLUMN id RESTART WITH ${nextId}`);
        }
      }
      await client.query(`UPDATE businesses b SET is_demo = true WHERE b.slug = ANY($1::text[])
        AND NOT EXISTS (SELECT 1 FROM business_registrations r WHERE r.business_id = b.id)`, [sampleSlugs]);
      if (verifyOnly) throw new VerifyRollback();
    }).catch((error) => {
      if (!(error instanceof VerifyRollback)) throw error;
    });
    return counts;
  } finally {
    source.close();
  }
}

class VerifyRollback extends Error {}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  loadEnvironment();
  const [source, flag, ...rest] = process.argv.slice(2);
  if (!source || (flag && flag !== "--verify-only") || rest.length) {
    throw new Error("Usage: npm run db:import -- path/to/snapshot.db [--verify-only]");
  }
  const db = connectPostgres();
  try {
    const counts = await importSqlite(db, source, { verifyOnly: Boolean(flag) });
    console.log(flag ? "Verified and rolled back." : "Import committed.");
    console.table(counts);
  } finally {
    await db.close();
  }
}
