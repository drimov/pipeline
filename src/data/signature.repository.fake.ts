import { Effect, Layer } from "effect"

import { createInMemoryTable } from "@/data/in-memory-table"
import {
  SignatureRepository,
  type Signature
} from "@/data/signature.repository"

export function signatureRepositoryFake(rows: readonly Signature[] = []) {
  return Layer.sync(SignatureRepository, () => {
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
  })
}
