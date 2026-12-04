import type { HistoryEntryRepository } from "@/data/history-entry.repository"
import { createInMemoryTable } from "@/data/in-memory-table"
import type { Person, PersonRepository } from "@/data/person.repository"
import type { SignatureRepository } from "@/data/signature.repository"

export function createInMemoryPersonRepository(
  history: HistoryEntryRepository,
  rows: readonly Person[] = [],
  signatures?: SignatureRepository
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
    update: async (id, patch, entry, signature) => {
      const updated = table.update(id, patch)
      if (entry) await history.create({ ...entry, personId: id })
      if (signature && !signatures)
        throw new Error("Aucun dépôt de signatures fourni au fake")
      if (signature && signatures && "create" in signature)
        await signatures.create({ ...signature.create, personId: id })
      if (signature && signatures && "update" in signature)
        await signatures.update(signature.update, signature.patch)
      return updated
    }
  }
}
