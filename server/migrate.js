import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { loadEnvironment } from "./config.js";
import { connectPostgres } from "./postgres.js";

const directory = new URL("./migrations/", import.meta.url);

export async function migrate(db) {
  const files = (await readdir(directory)).filter((file) => /^\d+_.+\.sql$/.test(file)).sort();
  await db.transaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(61837001)");
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    const { rows } = await client.query("SELECT version, checksum FROM schema_migrations ORDER BY version");
    for (const [index, row] of rows.entries()) {
      if (files[index] !== row.version) throw new Error(`Unexpected migration history at ${row.version}`);
    }
    for (const [index, file] of files.entries()) {
      const sql = await readFile(new URL(file, directory), "utf8");
      const checksum = createHash("sha256").update(sql.replace(/\r\n/g, "\n")).digest("hex");
      const previous = rows[index];
      if (previous && previous.checksum !== checksum) throw new Error(`Applied migration changed: ${file}`);
      if (previous) continue;
      await client.exec(sql);
      await client.query("INSERT INTO schema_migrations (version, checksum) VALUES ($1, $2)", [file, checksum]);
    }
  });
  return files.at(-1);
}

export async function checkSchema(db) {
  const files = (await readdir(directory)).filter((file) => /^\d+_.+\.sql$/.test(file)).sort();
  const { rows } = await db.query("SELECT version FROM schema_migrations ORDER BY version");
  if (files.some((file, index) => rows[index]?.version !== file)) {
    throw new Error("Run npm run db:migrate before starting the API");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  loadEnvironment();
  const db = connectPostgres();
  try {
    console.log("PostgreSQL schema is at", await migrate(db));
  } finally {
    await db.close();
  }
}
