import { Effect } from "effect"

import { databaseLayer, SqliteDatabase } from "@/data/db"
import { resetDatabase } from "@/data/reset-database"

await Effect.runPromise(
  Effect.gen(function* () {
    const db = yield* SqliteDatabase
    yield* Effect.promise(() => resetDatabase(db))
  }).pipe(Effect.provide(databaseLayer))
)
