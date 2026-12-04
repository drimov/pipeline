import {
  newestFirst,
  type HistoryEntry,
  type HistoryEntryRepository
} from "@/data/history-entry.repository"
import { createInMemoryTable } from "@/data/in-memory-table"

export function createInMemoryHistoryEntryRepository(
  rows: readonly HistoryEntry[] = []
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
