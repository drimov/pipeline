import { createInMemoryTable } from "@/data/in-memory-table"
import type {
  Signature,
  SignatureRepository
} from "@/data/signature.repository"

export function createInMemorySignatureRepository(
  rows: readonly Signature[] = []
): SignatureRepository {
  const table = createInMemoryTable(rows)
  return {
    list: async () => table.all(),
    listByPerson: async (personId) =>
      table
        .all()
        .filter((signature) => signature.personId === personId)
        .sort((a, b) => a.signedOn.localeCompare(b.signedOn)),
    create: async (input) => table.insert(input),
    update: async (id, patch) => table.update(id, patch)
  }
}
