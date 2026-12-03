import { DatabaseSync } from "node:sqlite";

import { drizzle } from "drizzle-orm/node-sqlite";
import { migrate } from "drizzle-orm/node-sqlite/migrator";

export const DEFAULT_DATABASE_PATH = "pipeline.db";

export function openDatabase(path: string = process.env.DATABASE_PATH ?? DEFAULT_DATABASE_PATH) {
  const client = new DatabaseSync(path);
  client.exec("PRAGMA foreign_keys = ON");
  const db = drizzle({ client });
  migrate(db, { migrationsFolder: "drizzle" });
  return db;
}

export type Database = ReturnType<typeof openDatabase>;

let database: Database | undefined;

export function getDatabase() {
  database ??= openDatabase();
  return database;
}
