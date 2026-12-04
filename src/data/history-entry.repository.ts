import { Context, DateTime, Effect, Layer } from "effect"

import { historyEntrySeed } from "@/data/fakes/history-entry.seed"
import { createInMemoryTable } from "@/data/in-memory-table"
import type { RefusalReason } from "@/data/person.repository"

export const historyKinds = [
  "created",
  "note",
  "stage",
  "signed",
  "finished",
  "refused",
  "abandoned",
  "call-done",
  "archived",
  "restored",
  "edited"
] as const
export type HistoryKind = (typeof historyKinds)[number]

export type HistoryEntry = {
  id: string
  personId: string
  date: string
  kind: HistoryKind
  text: string
  reason: RefusalReason | null
}

export type NewHistoryEntry = Omit<HistoryEntry, "id">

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

export function makeHistoryEntryRepository(
  rows: readonly HistoryEntry[]
): HistoryEntryRepository["Service"] {
  const table = createInMemoryTable(rows)
  return {
    list: () => Effect.sync(() => table.all()),
    listByPerson: (personId) =>
      Effect.sync(() =>
        newestFirst(table.all().filter((entry) => entry.personId === personId))
      ),
    create: (input) => Effect.sync(() => table.insert(input)),
    remove: (id) => Effect.sync(() => table.remove(id))
  }
}

export const historyEntryRepositoryLayer = Layer.effect(
  HistoryEntryRepository,
  Effect.map(DateTime.nowInCurrentZone, (now) =>
    makeHistoryEntryRepository(historyEntrySeed(now))
  )
)
