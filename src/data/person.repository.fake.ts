import type { HistoryEntryRepository } from "@/data/history-entry.repository"
import { createInMemoryTable } from "@/data/in-memory-table"
import type { Person, PersonRepository } from "@/data/person.repository"

export function createInMemoryPersonRepository(
  history: HistoryEntryRepository,
  rows: readonly Person[] = []
): PersonRepository {
  const table = createInMemoryTable(rows)
  return {
    list: async () => table.all(),
    get: async (id) => table.get(id),
    create: async (input, entry) => {
      const created = table.insert(input)
      if (entry) await history.create({ ...entry, personId: created.id })
      return created
    },
    update: async (id, patch, entry) => {
      const updated = table.update(id, patch)
      if (entry) await history.create({ ...entry, personId: id })
      return updated
    }
  }
}
