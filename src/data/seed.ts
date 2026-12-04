import { DateTime, Effect } from "effect"

import { getDatabase } from "@/data/db"
import { seedDatabase } from "@/data/seed-database"

const now = Effect.runSync(
  DateTime.nowInCurrentZone.pipe(Effect.provide(DateTime.layerCurrentZoneLocal))
)

seedDatabase(getDatabase(), now)
