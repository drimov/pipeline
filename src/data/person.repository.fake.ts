import { Effect, Layer } from "effect"

import { HistoryEntryRepository } from "@/data/history-entry.repository"
import { createInMemoryTable } from "@/data/in-memory-table"
import {
  PersonRepository,
  entriesOf,
  type Person
} from "@/data/person.repository"
import { SignatureRepository } from "@/data/signature.repository"

export function personRepositoryFake(rows: readonly Person[] = []) {
  return Layer.effect(
    PersonRepository,
    Effect.gen(function* () {
      const history = yield* HistoryEntryRepository
      const signatures = yield* SignatureRepository
      const table = createInMemoryTable(rows)
      return {
        list: () => Effect.sync(() => table.all()),
        get: (id) => Effect.sync(() => table.get(id)),
        create: (input, entry) =>
          Effect.gen(function* () {
            const created = table.insert(input)
            if (entry) yield* history.create({ ...entry, personId: created.id })
            return created
          }),
        update: (id, patch, entry, signature, removedEntryId) =>
          Effect.gen(function* () {
            const updated = table.update(id, patch)
            if (removedEntryId) {
              const removed = (yield* history.listByPerson(id)).find(
                (each) => each.id === removedEntryId
              )
              if (removed) yield* history.remove(removed.id)
            }
            for (const each of entriesOf(entry))
              yield* history.create({ ...each, personId: id })
            if (signature && "create" in signature)
              yield* signatures.create({ ...signature.create, personId: id })
            if (signature && "update" in signature)
              yield* signatures.update(signature.update, signature.patch)
            return updated
          })
      }
    })
  )
}
