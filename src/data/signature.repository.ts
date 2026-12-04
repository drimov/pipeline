import { asc, eq, sql } from "drizzle-orm"

import { getDatabase, type Database } from "@/data/db"
import { signatures } from "@/data/schema"

export type Signature = typeof signatures.$inferSelect

export type NewSignature = Omit<Signature, "id">

export type PersonSignature = Omit<NewSignature, "personId">

export type SignatureWrite =
  | { create: PersonSignature }
  | { update: string; patch: Partial<PersonSignature> }

export interface SignatureRepository {
  list(): Promise<Signature[]>
  listByPerson(personId: string): Promise<Signature[]>
  create(input: NewSignature): Promise<Signature>
  update(id: string, patch: Partial<NewSignature>): Promise<Signature>
}

// SQLite rowid keeps insertion order, as the in-memory fake does: no column holds it.
const insertionOrder = sql`rowid`

export function createSignatureRepository(db: Database): SignatureRepository {
  return {
    list: () => db.select().from(signatures).orderBy(insertionOrder),
    listByPerson: (personId) =>
      db
        .select()
        .from(signatures)
        .where(eq(signatures.personId, personId))
        .orderBy(asc(signatures.signedOn), insertionOrder),
    create: async (input) => {
      const [created] = await db.insert(signatures).values(input).returning()
      if (!created) throw new Error("Insertion de la signature sans retour")
      return created
    },
    update: async (id, patch) => {
      const [updated] = await db
        .update(signatures)
        .set(patch)
        .where(eq(signatures.id, id))
        .returning()
      if (!updated) throw new Error(`Signature introuvable : ${id}`)
      return updated
    }
  }
}

export function getSignatureRepository(): SignatureRepository {
  return createSignatureRepository(getDatabase())
}
