import { signatureSeed } from "@/data/fakes/signature.seed"
import { createInMemoryTable } from "@/data/in-memory-table"
import type { Source } from "@/data/person.repository"

export type Signature = {
  id: string
  personId: string
  signedOn: string
  amount: number | null
  source: Source | null
}

export type NewSignature = Omit<Signature, "id">

export interface SignatureRepository {
  list(): Promise<Signature[]>
  listByPerson(personId: string): Promise<Signature[]>
  create(input: NewSignature): Promise<Signature>
  update(id: string, patch: Partial<NewSignature>): Promise<Signature>
}

export function createSignatureRepository(
  rows: readonly Signature[]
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

const repository = createSignatureRepository(signatureSeed(new Date()))

export function getSignatureRepository(): SignatureRepository {
  return repository
}
