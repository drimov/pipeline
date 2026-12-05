import { createClient } from "@libsql/client"
import { drizzle } from "drizzle-orm/libsql"
import { migrate } from "drizzle-orm/libsql/migrator"
import { Config, Context, Effect, Layer, Option, Redacted } from "effect"

const isLocal = (url: string) => url === ":memory:" || url.startsWith("file:")

export async function openDatabase(url: string, authToken?: string) {
  const client = createClient({ url, authToken })
  await client.execute("PRAGMA foreign_keys = ON")
  const db = drizzle({ client })
  // Turso is migrated at deploy time with `vp run db:migrate`: the drizzle/ folder is not shipped with the server.
  if (isLocal(url)) await migrate(db, { migrationsFolder: "drizzle" })
  return db
}

export type Database = Awaited<ReturnType<typeof openDatabase>>

export class SqliteDatabase extends Context.Service<SqliteDatabase, Database>()(
  "SqliteDatabase"
) {}

export class DatabaseConfig extends Context.Service<
  DatabaseConfig,
  {
    readonly url: string
    readonly authToken: Option.Option<Redacted.Redacted>
  }
>()("DatabaseConfig") {
  static readonly layer = Layer.effect(
    this,
    Effect.gen(function* () {
      return {
        url: yield* Config.String("TURSO_DATABASE_URL").pipe(
          Config.withDefault("file:pipeline.db")
        ),
        authToken: yield* Config.option(Config.Redacted("TURSO_AUTH_TOKEN"))
      }
    })
  )
}

export const databaseLayer = Layer.effect(
  SqliteDatabase,
  Effect.gen(function* () {
    const { url, authToken } = yield* DatabaseConfig
    return yield* Effect.promise(() =>
      openDatabase(
        url,
        Option.getOrUndefined(Option.map(authToken, Redacted.value))
      )
    )
  })
).pipe(Layer.provide(DatabaseConfig.layer))
