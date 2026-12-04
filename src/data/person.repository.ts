import { eq, sql } from "drizzle-orm"
import { Context, Effect, Layer } from "effect"

import { getDatabase, type Database } from "@/data/db"
import type {
  personTypes,
  refusalReasons,
  sources,
  stages
} from "@/data/schema"
import { people } from "@/data/schema"

export type PersonType = (typeof personTypes)[number]
export type Stage = (typeof stages)[number]
export type Source = (typeof sources)[number]
export type RefusalReason = (typeof refusalReasons)[number]

export type Person = typeof people.$inferSelect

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

// SQLite rowid keeps insertion order, as the in-memory fake does: no column holds it.
const insertionOrder = sql`rowid`

export function makePersonRepository(
  db: Database
): PersonRepository["Service"] {
  const get = (id: string) =>
    db.select().from(people).where(eq(people.id, id)).get()

  return {
    list: () =>
      Effect.sync(() => db.select().from(people).orderBy(insertionOrder).all()),
    get: (id) => Effect.sync(() => get(id)),
    create: (input) =>
      Effect.sync(() => {
        const created = db.insert(people).values(input).returning().get()
        if (!created) throw new Error("Insertion de la personne sans retour")
        return created
      }),
    update: (id, patch) =>
      Effect.sync(() => {
        const updated =
          Object.keys(patch).length === 0
            ? get(id)
            : db
                .update(people)
                .set(patch)
                .where(eq(people.id, id))
                .returning()
                .get()
        if (!updated) throw new Error(`Personne introuvable : ${id}`)
        return updated
      })
  }
}

export const personRepositoryLayer = Layer.sync(PersonRepository, () =>
  makePersonRepository(getDatabase())
)
