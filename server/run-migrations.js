require("dotenv").config();

const { Pool } = require("pg");
const { migrateDatabase } = require("./migrate");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function runMigrations() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required in the server .env file");
  }
  await migrateDatabase(pool);
}

runMigrations()
  .then(() => pool.end())
  .catch(async (error) => {
    console.error("Migration failed:", error.message);
    await pool.end();
    process.exit(1);
  });
