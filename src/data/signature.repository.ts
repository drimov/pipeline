import { asc, eq, sql } from "drizzle-orm"
import { Context, Effect, Layer } from "effect"

import { databaseLayer, SqliteDatabase, type Database } from "@/data/db"
import { signatures } from "@/data/schema"

export type Signature = typeof signatures.$inferSelect

export type NewSignature = Omit<Signature, "id">

export type PersonSignature = Omit<NewSignature, "personId">

export type SignatureWrite =
  | { create: PersonSignature }
  | { update: string; patch: Partial<PersonSignature> }

export class SignatureRepository extends Context.Service<
  SignatureRepository,
  {
    list(): Effect.Effect<Signature[]>
    listByPerson(personId: string): Effect.Effect<Signature[]>
    create(input: NewSignature): Effect.Effect<Signature>
    update(id: string, patch: Partial<NewSignature>): Effect.Effect<Signature>
  }
>()("SignatureRepository") {}

// SQLite rowid keeps insertion order, as the in-memory fake does: no column holds it.
const insertionOrder = sql`rowid`

export function makeSignatureRepository(
  db: Database
): SignatureRepository["Service"] {
  return {
    list: () =>
      Effect.promise(() =>
        db.select().from(signatures).orderBy(insertionOrder).all()
      ),
    listByPerson: (personId) =>
      Effect.promise(() =>
        db
          .select()
          .from(signatures)
          .where(eq(signatures.personId, personId))
          .orderBy(asc(signatures.signedOn), insertionOrder)
          .all()
      ),
    create: (input) =>
      Effect.promise(async () => {
        const created = await db
          .insert(signatures)
          .values(input)
          .returning()
          .get()
        if (!created) throw new Error("Insertion de la signature sans retour")
        return created
      }),
    update: (id, patch) =>
      Effect.promise(async () => {
        const updated = await db
          .update(signatures)
          .set(patch)
          .where(eq(signatures.id, id))
          .returning()
          .get()
        if (!updated) throw new Error(`Signature introuvable : ${id}`)
        return updated
      })
  }
}

export const signatureRepositoryLayer = Layer.effect(
  SignatureRepository,
  Effect.gen(function* () {
    return makeSignatureRepository(yield* SqliteDatabase)
  })
).pipe(Layer.provide(databaseLayer))
