import { and, eq, sql } from "drizzle-orm"
import { Context, Effect, Layer } from "effect"

import { databaseLayer, SqliteDatabase, type Database } from "@/data/db"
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

export class PersonRepository extends Context.Service<
  PersonRepository,
  {
    list(): Effect.Effect<Person[]>
    get(id: string): Effect.Effect<Person | undefined>
    create(input: NewPerson, entry?: PersonEntry): Effect.Effect<Person>
    update(
      id: string,
      patch: Partial<NewPerson>,
      entry?: PersonEntry | readonly PersonEntry[],
      signature?: SignatureWrite,
      removedEntryId?: string
    ): Effect.Effect<Person>
  }
>()("PersonRepository") {}

export const entriesOf = (
  entry: PersonEntry | readonly PersonEntry[] | undefined
): readonly PersonEntry[] =>
  entry === undefined ? [] : "kind" in entry ? [entry] : entry

// SQLite rowid keeps insertion order, as the in-memory fake does: no column holds it.
const insertionOrder = sql`rowid`

// The person, its history entries and its signature are written here, in one
// transaction, not by the service.
export function makePersonRepository(
  db: Database
): PersonRepository["Service"] {
  return {
    list: () =>
      Effect.promise(() =>
        db.select().from(people).orderBy(insertionOrder).all()
      ),
    get: (id) =>
      Effect.promise(() =>
        db.select().from(people).where(eq(people.id, id)).get()
      ),
    create: (input, entry) =>
      Effect.promise(() =>
        db.transaction(async (tx) => {
          const created = await tx
            .insert(people)
            .values(input)
            .returning()
            .get()
          if (!created) throw new Error("Insertion de la personne sans retour")
          if (entry)
            await tx
              .insert(historyEntries)
              .values({ ...entry, personId: created.id })
              .run()
          return created
        })
      ),
    update: (id, patch, entry, signature, removedEntryId) =>
      Effect.promise(() =>
        db.transaction(async (tx) => {
          const updated =
            Object.keys(patch).length === 0
              ? await tx.select().from(people).where(eq(people.id, id)).get()
              : await tx
                  .update(people)
                  .set(patch)
                  .where(eq(people.id, id))
                  .returning()
                  .get()
          if (!updated) throw new Error(`Personne introuvable : ${id}`)
          if (removedEntryId)
            await tx
              .delete(historyEntries)
              .where(
                and(
                  eq(historyEntries.id, removedEntryId),
                  eq(historyEntries.personId, id)
                )
              )
              .run()
          for (const each of entriesOf(entry))
            await tx
              .insert(historyEntries)
              .values({ ...each, personId: id })
              .run()
          if (signature && "create" in signature)
            await tx
              .insert(signatures)
              .values({ ...signature.create, personId: id })
              .run()
          if (signature && "update" in signature) {
            const signed = await tx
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
      )
  }
}

export const personRepositoryLayer = Layer.effect(
  PersonRepository,
  Effect.gen(function* () {
    return makePersonRepository(yield* SqliteDatabase)
  })
).pipe(Layer.provide(databaseLayer))
