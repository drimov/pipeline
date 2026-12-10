import { reset } from "drizzle-seed"

import type { Database } from "@/data/db"
import { historyEntries, people, signatures } from "@/data/schema"

export function resetDatabase(db: Database) {
  return reset(db, { people, historyEntries, signatures })
}
