import { and, eq, sql } from "drizzle-orm"

import { getDatabase, type Database } from "@/data/db"
import type { PersonEntry } from "@/data/history-entry.repository"
import type {
  personTypes,
  refusalReasons,
  sources,
  stages
} from "@/data/schema"
import { historyEntries, people, signatures } from "@/data/schema"
import type { SignatureWrite } from "@/data/signature.repository"

export type PersonType = (typeof personTypes)[number]
export type Stage = (typeof stages)[number]
export type Source = (typeof sources)[number]
export type RefusalReason = (typeof refusalReasons)[number]

export type Person = typeof people.$inferSelect

export type NewPerson = Omit<Person, "id">

export interface PersonRepository {
  list(): Promise<Person[]>
  get(id: string): Promise<Person | undefined>
  create(input: NewPerson, entry?: PersonEntry): Promise<Person>
  update(
    id: string,
    patch: Partial<NewPerson>,
    entry?: PersonEntry,
    signature?: SignatureWrite
  ): Promise<Person>
}

// SQLite rowid keeps insertion order, as the in-memory fake does: no column holds it.
const insertionOrder = sql`rowid`

// node:sqlite is synchronous: a Drizzle transaction must run synchronously, so the
// person, its history entry and its signature are written here, in one transaction,
// not by the service.
export function createPersonRepository(db: Database): PersonRepository {
  return {
    list: () => db.select().from(people).orderBy(insertionOrder),
    get: async (id) => {
      const [row] = await db.select().from(people).where(eq(people.id, id))
      return row
    },
    create: async (input, entry) =>
      db.transaction((tx) => {
        const created = tx.insert(people).values(input).returning().get()
        if (!created) throw new Error("Insertion de la personne sans retour")
        if (entry)
          tx.insert(historyEntries)
            .values({ ...entry, personId: created.id })
            .run()
        return created
      }),
    update: async (id, patch, entry, signature) =>
      db.transaction((tx) => {
        const updated =
          Object.keys(patch).length === 0
            ? tx.select().from(people).where(eq(people.id, id)).get()
            : tx
                .update(people)
                .set(patch)
                .where(eq(people.id, id))
                .returning()
                .get()
        if (!updated) throw new Error(`Personne introuvable : ${id}`)
        if (entry)
          tx.insert(historyEntries)
            .values({ ...entry, personId: id })
            .run()
        if (signature && "create" in signature)
          tx.insert(signatures)
            .values({ ...signature.create, personId: id })
            .run()
        if (signature && "update" in signature) {
          const signed = tx
            .update(signatures)
            .set(signature.patch)
            .where(
              and(
                eq(signatures.id, signature.update),
                eq(signatures.personId, id)
              )
            )
            .returning()
            .get()
          if (!signed)
            throw new Error(`Signature introuvable : ${signature.update}`)
        }
        return updated
      })
  }
}

export function getPersonRepository(): PersonRepository {
  return createPersonRepository(getDatabase())
}
