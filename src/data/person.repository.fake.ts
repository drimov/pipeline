import { Effect, Layer } from "effect"

import { createInMemoryTable } from "@/data/in-memory-table"
import { PersonRepository, type Person } from "@/data/person.repository"

export function personRepositoryFake(rows: readonly Person[] = []) {
  return Layer.sync(PersonRepository, () => {
    const table = createInMemoryTable(rows)
    return {
      list: () => Effect.sync(() => table.all()),
      get: (id) => Effect.sync(() => table.get(id)),
      create: (input) => Effect.sync(() => table.insert(input)),
      update: (id, patch) => Effect.sync(() => table.update(id, patch))
    }
  })
}
