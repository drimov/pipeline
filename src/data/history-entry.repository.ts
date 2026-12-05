import { desc, eq, sql } from "drizzle-orm"
import { Context, Effect, Layer } from "effect"

import { databaseLayer, SqliteDatabase, type Database } from "@/data/db"
import type { historyKinds } from "@/data/schema"
import { historyEntries } from "@/data/schema"

export type HistoryKind = (typeof historyKinds)[number]

export type HistoryEntry = typeof historyEntries.$inferSelect

export type NewHistoryEntry = Omit<HistoryEntry, "id">

export type PersonEntry = Omit<NewHistoryEntry, "personId">

export class HistoryEntryRepository extends Context.Service<
  HistoryEntryRepository,
  {
    list(): Effect.Effect<HistoryEntry[]>
    listByPerson(personId: string): Effect.Effect<HistoryEntry[]>
    create(input: NewHistoryEntry): Effect.Effect<HistoryEntry>
    remove(id: string): Effect.Effect<void>
  }
>()("HistoryEntryRepository") {}

export function newestFirst(entries: HistoryEntry[]): HistoryEntry[] {
  return [...entries].reverse().sort((a, b) => b.date.localeCompare(a.date))
}

// SQLite rowid keeps insertion order, as the in-memory fake does: no column holds it.
const insertionOrder = sql`rowid`

export function makeHistoryEntryRepository(
  db: Database
): HistoryEntryRepository["Service"] {
  return {
    list: () =>
      Effect.promise(() =>
        db.select().from(historyEntries).orderBy(insertionOrder).all()
      ),
    listByPerson: (personId) =>
      Effect.promise(() =>
        db
          .select()
          .from(historyEntries)
          .where(eq(historyEntries.personId, personId))
          .orderBy(desc(historyEntries.date), desc(insertionOrder))
          .all()
      ),
    create: (input) =>
      Effect.promise(async () => {
        const created = await db
          .insert(historyEntries)
          .values(input)
          .returning()
          .get()
        if (!created) throw new Error("Insertion de l'historique sans retour")
        return created
      }),
    remove: (id) =>
      Effect.promise(async () => {
        await db.delete(historyEntries).where(eq(historyEntries.id, id)).run()
      })
  }
}

export const historyEntryRepositoryLayer = Layer.effect(
  HistoryEntryRepository,
  Effect.gen(function* () {
    return makeHistoryEntryRepository(yield* SqliteDatabase)
  })
).pipe(Layer.provide(databaseLayer))
