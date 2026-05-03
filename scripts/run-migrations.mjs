import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

const { Pool } = pg;

const DEFAULT_DATABASE_URL =
  "postgresql://video_calling_user:video_calling_password@localhost:5432/video_calling";

function getDatabaseUrl() {
  const value = process.env.DATABASE_URL;
  if (value) {
    return value;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("DATABASE_URL is required in production.");
  }

  return DEFAULT_DATABASE_URL;
}

async function runMigrations() {
  const pool = new Pool({
    connectionString: getDatabaseUrl(),
    max: 5,
  });

  try {
    const currentFilePath = fileURLToPath(import.meta.url);
    const currentDirectoryPath = path.dirname(currentFilePath);
    const migrationsDirectoryPath = path.resolve(currentDirectoryPath, "../db/migrations");

    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id BIGSERIAL PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const migrationFileNames = (await readdir(migrationsDirectoryPath))
      .filter((fileName) => fileName.endsWith(".sql"))
      .sort((left, right) => left.localeCompare(right));

    for (const migrationFileName of migrationFileNames) {
      const existingMigration = await pool.query(
        "SELECT 1 FROM schema_migrations WHERE name = $1 LIMIT 1",
        [migrationFileName],
      );

      if (existingMigration.rowCount) {
        continue;
      }

      const migrationFilePath = path.join(migrationsDirectoryPath, migrationFileName);
      const migrationSql = await readFile(migrationFilePath, "utf8");

      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(migrationSql);
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [migrationFileName]);
        await client.query("COMMIT");
        console.log(`Applied migration: ${migrationFileName}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    console.log("Migrations are up to date.");
  } finally {
    await pool.end();
  }
}

runMigrations().catch((error) => {
  console.error("Migration failed:", error);
  process.exitCode = 1;
});
