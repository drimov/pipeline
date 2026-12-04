import { Effect, Layer } from "effect"

import {
  HistoryEntryRepository,
  newestFirst,
  type HistoryEntry
} from "@/data/history-entry.repository"
import { createInMemoryTable } from "@/data/in-memory-table"

export function historyEntryRepositoryFake(rows: readonly HistoryEntry[] = []) {
  return Layer.sync(HistoryEntryRepository, () => {
    const table = createInMemoryTable(rows)
    return {
      list: () => Effect.sync(() => table.all()),
      listByPerson: (personId) =>
        Effect.sync(() =>
          newestFirst(
            table.all().filter((entry) => entry.personId === personId)
          )
        ),
      create: (input) => Effect.sync(() => table.insert(input)),
      remove: (id) => Effect.sync(() => table.remove(id))
    }
  })
}
