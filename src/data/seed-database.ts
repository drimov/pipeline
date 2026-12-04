import type { DateTime } from "effect"

import type { Database } from "@/data/db"
import { historyEntrySeed } from "@/data/fakes/history-entry.seed"
import { personSeed } from "@/data/fakes/person.seed"
import { historyEntries, people } from "@/data/schema"

export function seedDatabase(db: Database, now: DateTime.Zoned) {
  db.transaction((tx) => {
    tx.delete(historyEntries).run()
    tx.delete(people).run()
    tx.insert(people).values(personSeed(now)).run()
    tx.insert(historyEntries).values(historyEntrySeed(now)).run()
  })
}
