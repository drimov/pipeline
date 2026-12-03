import { DatabaseSync } from "node:sqlite";

export const DEFAULT_DATABASE_PATH = "pipeline.db";

export function openDatabase(path: string = process.env.DATABASE_PATH ?? DEFAULT_DATABASE_PATH) {
  const db = new DatabaseSync(path);
  db.exec("CREATE TABLE IF NOT EXISTS example (id TEXT PRIMARY KEY)");
  return db;
}

let database: DatabaseSync | undefined;

/** Shared server-side connection to the app database. */
export function getDatabase() {
  database ??= openDatabase();
  return database;
}
