import { DatabaseSync } from "node:sqlite"

import { drizzle } from "drizzle-orm/node-sqlite"
import { migrate } from "drizzle-orm/node-sqlite/migrator"
import { Config, Context, Effect, Layer } from "effect"

export function openDatabase(path: string) {
  const client = new DatabaseSync(path)
  client.exec("PRAGMA foreign_keys = ON")
  const db = drizzle({ client })
  migrate(db, { migrationsFolder: "drizzle" })
  return db
}

export type Database = ReturnType<typeof openDatabase>

export class SqliteDatabase extends Context.Service<SqliteDatabase, Database>()(
  "SqliteDatabase"
) {}

export class DatabaseConfig extends Context.Service<
  DatabaseConfig,
  { readonly path: string }
>()("DatabaseConfig") {
  static readonly layer = Layer.effect(
    this,
    Effect.gen(function* () {
      return {
        path: yield* Config.String("DATABASE_PATH").pipe(
          Config.withDefault("pipeline.db")
        )
      }
    })
  )
}

export const databaseLayer = Layer.effect(
  SqliteDatabase,
  Effect.gen(function* () {
    const { path } = yield* DatabaseConfig
    return openDatabase(path)
  })
).pipe(Layer.provide(DatabaseConfig.layer))
