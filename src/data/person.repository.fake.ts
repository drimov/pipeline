import { Effect, Layer } from "effect"

import { HistoryEntryRepository } from "@/data/history-entry.repository"
import { createInMemoryTable } from "@/data/in-memory-table"
import { PersonRepository, type Person } from "@/data/person.repository"

export function personRepositoryFake(rows: readonly Person[] = []) {
  return Layer.effect(
    PersonRepository,
    Effect.gen(function* () {
      const history = yield* HistoryEntryRepository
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
        update: (id, patch, entry) =>
          Effect.gen(function* () {
            const updated = table.update(id, patch)
            if (entry) yield* history.create({ ...entry, personId: id })
            return updated
          })
      }
    })
  )
}
