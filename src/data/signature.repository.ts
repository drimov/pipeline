import { Context, DateTime, Effect, Layer } from "effect"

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

export class SignatureRepository extends Context.Service<
  SignatureRepository,
  {
    list(): Effect.Effect<Signature[]>
    listByPerson(personId: string): Effect.Effect<Signature[]>
    create(input: NewSignature): Effect.Effect<Signature>
    update(id: string, patch: Partial<NewSignature>): Effect.Effect<Signature>
  }
>()("SignatureRepository") {}

export function makeSignatureRepository(
  rows: readonly Signature[]
): SignatureRepository["Service"] {
  const table = createInMemoryTable(rows)
  return {
    list: () => Effect.sync(() => table.all()),
    listByPerson: (personId) =>
      Effect.sync(() =>
        table
          .all()
          .filter((signature) => signature.personId === personId)
          .sort((a, b) => a.signedOn.localeCompare(b.signedOn))
      ),
    create: (input) => Effect.sync(() => table.insert(input)),
    update: (id, patch) => Effect.sync(() => table.update(id, patch))
  }
}

export const signatureRepositoryLayer = Layer.effect(
  SignatureRepository,
  Effect.map(DateTime.nowInCurrentZone, (now) =>
    makeSignatureRepository(signatureSeed(now))
  )
)
