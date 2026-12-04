import { eq, sql } from "drizzle-orm"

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

export interface PersonRepository {
  list(): Promise<Person[]>
  get(id: string): Promise<Person | undefined>
  create(input: NewPerson): Promise<Person>
  update(id: string, patch: Partial<NewPerson>): Promise<Person>
}

// SQLite rowid keeps insertion order, as the in-memory fake does: no column holds it.
const insertionOrder = sql`rowid`

export function createPersonRepository(db: Database): PersonRepository {
  async function get(id: string) {
    const [row] = await db.select().from(people).where(eq(people.id, id))
    return row
  }

  return {
    list: () => db.select().from(people).orderBy(insertionOrder),
    get,
    create: async (input) => {
      const [created] = await db.insert(people).values(input).returning()
      if (!created) throw new Error("Insertion de la personne sans retour")
      return created
    },
    update: async (id, patch) => {
      const [updated] =
        Object.keys(patch).length === 0
          ? [await get(id)]
          : await db
              .update(people)
              .set(patch)
              .where(eq(people.id, id))
              .returning()
      if (!updated) throw new Error(`Personne introuvable : ${id}`)
      return updated
    }
  }
}

export function getPersonRepository(): PersonRepository {
  return createPersonRepository(getDatabase())
}
