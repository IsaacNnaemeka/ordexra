import pg from "pg";

export function connectPostgres(env = process.env) {
  if (!env.DATABASE_URL) throw new Error("Set DATABASE_URL to the Ordexra PostgreSQL database");
  const url = new URL(env.DATABASE_URL);
  if (!["postgres:", "postgresql:"].includes(url.protocol)) throw new Error("DATABASE_URL must be PostgreSQL");
  if ([...url.searchParams.keys()].some((key) => key.startsWith("ssl") || key === "uselibpqcompat")) {
    throw new Error("Configure database TLS with DATABASE_TLS and DATABASE_CA instead of URL parameters");
  }
  const tls = env.DATABASE_TLS || (env.NODE_ENV === "production" ? "verify" : "off");
  if (!["verify", "off"].includes(tls)) throw new Error("DATABASE_TLS must be verify or off");
  const pool = new pg.Pool({
    connectionString: url.toString(),
    ssl: tls === "verify" ? { rejectUnauthorized: true, ca: env.DATABASE_CA || undefined } : false,
    max: 10,
    connectionTimeoutMillis: 4000,
    statement_timeout: 8000,
    idle_in_transaction_session_timeout: 12000,
    options: "-c timezone=UTC",
  });
  pool.on("error", (error) => console.error("PostgreSQL pool error", error.code || error.name));
  return {
    query: (sql, values) => pool.query(sql, values),
    async transaction(work) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await work({
          query: (sql, values) => client.query(sql, values),
          exec: (sql) => client.query(sql),
        });
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}
