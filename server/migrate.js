const fs = require("fs");
const path = require("path");

const MIGRATION_LOCK_ID = 814203771;

async function migrateDatabase(pool) {
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK_ID]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const migrationDirectory = path.join(
      __dirname,
      "..",
      "database",
      "migrations",
    );
    const files = fs
      .readdirSync(migrationDirectory)
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const file of files) {
      await client.query("BEGIN");
      try {
        const applied = await client.query(
          "SELECT 1 FROM schema_migrations WHERE filename = $1",
          [file],
        );
        if (!applied.rows[0]) {
          const sql = fs.readFileSync(
            path.join(migrationDirectory, file),
            "utf8",
          );
          await client.query(sql);
          await client.query(
            "INSERT INTO schema_migrations (filename) VALUES ($1)",
            [file],
          );
          console.log(`Applied migration: ${file}`);
        }
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  } finally {
    await client
      .query("SELECT pg_advisory_unlock($1)", [MIGRATION_LOCK_ID])
      .catch(() => undefined);
    client.release();
  }
}

module.exports = { migrateDatabase };
