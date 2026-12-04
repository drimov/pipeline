import type { HistoryEntry } from "@/data/history-entry.repository"
import { createInMemoryHistoryEntryRepository } from "@/data/history-entry.repository.fake"
import type { Person } from "@/data/person.repository"
import { createInMemoryPersonRepository } from "@/data/person.repository.fake"
import type { Signature } from "@/data/signature.repository"
import { createInMemorySignatureRepository } from "@/data/signature.repository.fake"

export type { Person } from "@/data/person.repository"
export { personSeed, seedIds } from "@/data/fakes/person.seed"

export const now = new Date(2026, 11, 4, 10, 0)
export const today = "2026-12-04"

let sequence = 0

export function person(overrides: Partial<Person> = {}): Person {
  sequence += 1
  return {
    id: `person-${sequence}`,
    type: "prospect",
    firstName: "Ana",
    lastName: `Durand ${sequence}`,
    company: null,
    phone: null,
    email: null,
    source: null,
    referredBy: null,
    about: null,
    clientSince: null,
    stage: "to-contact",
    amount: null,
    refusalReason: null,
    refusedOn: null,
    followUpReason: null,
    followUpDate: null,
    followUpTime: null,
    followUpDoneOn: null,
    archivedAt: null,
    createdAt: new Date(2026, 10, sequence),
    ...overrides
  }
}

export function repositories({
  people = [],
  history = [],
  signatures = []
}: {
  people?: Person[]
  history?: HistoryEntry[]
  signatures?: Signature[]
} = {}) {
  const historyEntries = createInMemoryHistoryEntryRepository(history)
  const signatureRows = createInMemorySignatureRepository(signatures)
  return {
    people: createInMemoryPersonRepository(
      historyEntries,
      people,
      signatureRows
    ),
    history: historyEntries,
    signatures: signatureRows
  }
}
