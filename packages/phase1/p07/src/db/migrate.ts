import fs from "node:fs";
import path from "node:path";
import type { SqliteDb } from "./sqlite";

type MigrationRow = { filename: string };

export const filenameCompare = (a: string, b: string) =>
  a.localeCompare(b, "en", { numeric: true, sensitivity: "base" });

export function migrate(db: SqliteDb, migrationsDir: string) {
  if (!fs.existsSync(migrationsDir)) {
    throw new Error(`Migrations dir not found: ${migrationsDir}`);
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const rows = db
    .prepare("SELECT filename FROM schema_migrations")
    .all() as MigrationRow[];

  const applied = new Set(rows.map((r) => r.filename));

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort(filenameCompare);

  const insert = db.prepare(
    "INSERT INTO schema_migrations (filename, applied_at) VALUES (?, ?)",
  );

  const nowISO = () => new Date().toISOString();

  const tx = db.transaction(() => {
    for (const file of files) {
      if (applied.has(file)) continue;

      const fullPath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(fullPath, "utf8");

      db.exec(sql);
      insert.run(file, nowISO());
    }
  });

  tx();
}
