import { Context, DateTime, Effect, Layer } from "effect"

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

export class PersonRepository extends Context.Service<
  PersonRepository,
  {
    list(): Effect.Effect<Person[]>
    get(id: string): Effect.Effect<Person | undefined>
    create(input: NewPerson): Effect.Effect<Person>
    update(id: string, patch: Partial<NewPerson>): Effect.Effect<Person>
  }
>()("PersonRepository") {}

export function makePersonRepository(
  rows: readonly Person[]
): PersonRepository["Service"] {
  const table = createInMemoryTable(rows)
  return {
    list: () => Effect.sync(() => table.all()),
    get: (id) => Effect.sync(() => table.get(id)),
    create: (input) => Effect.sync(() => table.insert(input)),
    update: (id, patch) => Effect.sync(() => table.update(id, patch))
  }
}

export const personRepositoryLayer = Layer.effect(
  PersonRepository,
  Effect.map(DateTime.nowInCurrentZone, (now) =>
    makePersonRepository(personSeed(now))
  )
)
