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

export interface HistoryEntryRepository {
  list(): Promise<HistoryEntry[]>
  listByPerson(personId: string): Promise<HistoryEntry[]>
  create(input: NewHistoryEntry): Promise<HistoryEntry>
  remove(id: string): Promise<void>
}

export function newestFirst(entries: HistoryEntry[]): HistoryEntry[] {
  return [...entries].reverse().sort((a, b) => b.date.localeCompare(a.date))
}

export function createHistoryEntryRepository(
  rows: readonly HistoryEntry[]
): HistoryEntryRepository {
  const table = createInMemoryTable(rows)
  return {
    list: async () => table.all(),
    listByPerson: async (personId) =>
      newestFirst(table.all().filter((entry) => entry.personId === personId)),
    create: async (input) => table.insert(input),
    remove: async (id) => table.remove(id)
  }
}

const repository = createHistoryEntryRepository(historyEntrySeed(new Date()))

export function getHistoryEntryRepository(): HistoryEntryRepository {
  return repository
}
