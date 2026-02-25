import Database from "better-sqlite3";

export type SqliteDb = Database.Database;

export function openDb(filename: string): SqliteDb {
  const db = new Database(filename);

  // reliability PRAGMAs
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");

  if (filename === ":memory:") {
    db.pragma("journal_mode = MEMORY");
  } else {
    db.pragma("journal_mode = WAL");
  }

  db.pragma("synchronous = NORMAL");
  db.pragma("temp_store = MEMORY");

  return db;
}
