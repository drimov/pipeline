import { desc, eq, sql } from "drizzle-orm"

import { getDatabase, type Database } from "@/data/db"
import type { historyKinds } from "@/data/schema"
import { historyEntries } from "@/data/schema"

export type HistoryKind = (typeof historyKinds)[number]

export type HistoryEntry = typeof historyEntries.$inferSelect

export type NewHistoryEntry = Omit<HistoryEntry, "id">

export type PersonEntry = Omit<NewHistoryEntry, "personId">

export interface HistoryEntryRepository {
  list(): Promise<HistoryEntry[]>
  listByPerson(personId: string): Promise<HistoryEntry[]>
  create(input: NewHistoryEntry): Promise<HistoryEntry>
  remove(id: string): Promise<void>
}

export function newestFirst(entries: HistoryEntry[]): HistoryEntry[] {
  return [...entries].reverse().sort((a, b) => b.date.localeCompare(a.date))
}

// SQLite rowid keeps insertion order, as the in-memory fake does: no column holds it.
const insertionOrder = sql`rowid`

export function createHistoryEntryRepository(
  db: Database
): HistoryEntryRepository {
  return {
    list: () => db.select().from(historyEntries).orderBy(insertionOrder),
    listByPerson: (personId) =>
      db
        .select()
        .from(historyEntries)
        .where(eq(historyEntries.personId, personId))
        .orderBy(desc(historyEntries.date), desc(insertionOrder)),
    create: async (input) => {
      const [created] = await db
        .insert(historyEntries)
        .values(input)
        .returning()
      if (!created) throw new Error("Insertion de l'historique sans retour")
      return created
    },
    remove: async (id) => {
      await db.delete(historyEntries).where(eq(historyEntries.id, id))
    }
  }
}

export function getHistoryEntryRepository(): HistoryEntryRepository {
  return createHistoryEntryRepository(getDatabase())
}
