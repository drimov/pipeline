import type { DateTime } from "effect"

import type { Database } from "@/data/db"
import { historyEntrySeed } from "@/data/fakes/history-entry.seed"
import { personSeed } from "@/data/fakes/person.seed"
import { signatureSeed } from "@/data/fakes/signature.seed"
import { historyEntries, people, signatures } from "@/data/schema"

export function seedDatabase(db: Database, now: DateTime.Zoned) {
  return db.transaction(async (tx) => {
    await tx.delete(signatures).run()
    await tx.delete(historyEntries).run()
    await tx.delete(people).run()
    await tx.insert(people).values(personSeed(now)).run()
    await tx.insert(historyEntries).values(historyEntrySeed(now)).run()
    await tx.insert(signatures).values(signatureSeed(now)).run()
  })
}
