import { DateTime, Effect } from "effect"

import { databaseLayer, SqliteDatabase } from "@/data/db"
import { seedDatabase } from "@/data/seed-database"

await Effect.runPromise(
  Effect.gen(function* () {
    const db = yield* SqliteDatabase
    const now = yield* DateTime.nowInCurrentZone
    yield* Effect.promise(() => seedDatabase(db, now))
  }).pipe(
    Effect.provide(databaseLayer),
    Effect.provide(DateTime.layerCurrentZoneLocal)
  )
)
