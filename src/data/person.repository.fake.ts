import { createInMemoryTable } from "@/data/in-memory-table"
import type { Person, PersonRepository } from "@/data/person.repository"

export function createInMemoryPersonRepository(
  rows: readonly Person[] = []
): PersonRepository {
  const table = createInMemoryTable(rows)
  return {
    list: async () => table.all(),
    get: async (id) => table.get(id),
    create: async (input) => table.insert(input),
    update: async (id, patch) => table.update(id, patch)
  }
}
