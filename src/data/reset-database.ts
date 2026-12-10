import type { Database } from "@/data/db"
import { historyEntries, people, signatures } from "@/data/schema"

export function resetDatabase(db: Database) {
  return db.transaction(async (tx) => {
    await tx.delete(signatures).run()
    await tx.delete(historyEntries).run()
    await tx.delete(people).run()
  })
}
