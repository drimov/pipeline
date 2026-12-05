import { DateTime, Effect } from "effect"

import { databaseLayer, SqliteDatabase } from "@/data/db"
import { seedDatabase } from "@/data/seed-database"

Effect.runSync(
  Effect.gen(function* () {
    const db = yield* SqliteDatabase
    const now = yield* DateTime.nowInCurrentZone
    seedDatabase(db, now)
  }).pipe(
    Effect.provide(databaseLayer),
    Effect.provide(DateTime.layerCurrentZoneLocal)
  )
)
