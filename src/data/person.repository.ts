import { personSeed } from "@/data/fakes/person.seed"
import { createInMemoryTable } from "@/data/in-memory-table"

export const personTypes = ["prospect", "client"] as const
export type PersonType = (typeof personTypes)[number]

export const stages = [
  "to-contact",
  "in-discussion",
  "negotiation",
  "signed"
] as const
export type Stage = (typeof stages)[number]

export const sources = [
  "linkedin",
  "referral",
  "trade-show",
  "website",
  "word-of-mouth",
  "other"
] as const
export type Source = (typeof sources)[number]

export const refusalReasons = [
  "price",
  "timing",
  "competitor",
  "no-need",
  "no-answer",
  "other"
] as const
export type RefusalReason = (typeof refusalReasons)[number]

export type Person = {
  id: string
  type: PersonType
  firstName: string
  lastName: string
  company: string | null
  phone: string | null
  email: string | null
  source: Source | null
  referredBy: string | null
  about: string | null
  clientSince: string | null
  stage: Stage | null
  amount: number | null
  refusalReason: RefusalReason | null
  refusedOn: string | null
  followUpReason: string | null
  followUpDate: string | null
  followUpTime: string | null
  followUpDoneOn: string | null
  archivedAt: string | null
  createdAt: Date
}

export type NewPerson = Omit<Person, "id">

export interface PersonRepository {
  list(): Promise<Person[]>
  get(id: string): Promise<Person | undefined>
  create(input: NewPerson): Promise<Person>
  update(id: string, patch: Partial<NewPerson>): Promise<Person>
}

export function createPersonRepository(
  rows: readonly Person[]
): PersonRepository {
  const table = createInMemoryTable(rows)
  return {
    list: async () => table.all(),
    get: async (id) => table.get(id),
    create: async (input) => table.insert(input),
    update: async (id, patch) => table.update(id, patch)
  }
}

const repository = createPersonRepository(personSeed(new Date()))

export function getPersonRepository(): PersonRepository {
  return repository
}
