import { DateTime, Effect } from "effect"
import { describe, expect, it } from "vite-plus/test"

import { openDatabase } from "@/data/db"
import { historyEntrySeed } from "@/data/fakes/history-entry.seed"
import { personSeed, seedIds } from "@/data/fakes/person.seed"
import { signatureSeed } from "@/data/fakes/signature.seed"
import {
  makeHistoryEntryRepository,
  newestFirst
} from "@/data/history-entry.repository"
import { makePersonRepository } from "@/data/person.repository"
import { seedDatabase } from "@/data/seed-database"
import { makeSignatureRepository } from "@/data/signature.repository"

const now = DateTime.makeZonedUnsafe(
  { year: 2026, month: 12, day: 4, hour: 10 },
  { timeZone: "Europe/Paris", adjustForTimeZone: true }
)

const run = <A>(effect: Effect.Effect<A>) => Effect.runPromise(effect)

describe("Chargement des données de démonstration", () => {
  it("charge les personnes et leur historique dans une base vide", async () => {
    const db = await openDatabase(":memory:")

    await seedDatabase(db, now)

    expect(await run(makePersonRepository(db).list())).toEqual(personSeed(now))
    expect(
      await run(makeHistoryEntryRepository(db).listByPerson(seedIds.hugo))
    ).toEqual(
      newestFirst(
        historyEntrySeed(now).filter((entry) => entry.personId === seedIds.hugo)
      )
    )
    expect(await run(makeHistoryEntryRepository(db).list())).toHaveLength(
      historyEntrySeed(now).length
    )
  })

  it("remplace les données au lieu de les dupliquer", async () => {
    const db = await openDatabase(":memory:")
    await run(
      makePersonRepository(db).create({
        ...personSeed(now)[0]!,
        firstName: "Ancienne"
      })
    )

    await seedDatabase(db, now)
    await seedDatabase(db, now)

    expect(await run(makePersonRepository(db).list())).toHaveLength(
      personSeed(now).length
    )
    expect(await run(makeHistoryEntryRepository(db).list())).toHaveLength(
      historyEntrySeed(now).length
    )
  })

  it("charge les signatures, sans les dupliquer", async () => {
    const db = await openDatabase(":memory:")

    await seedDatabase(db, now)
    await seedDatabase(db, now)

    expect(await run(makeSignatureRepository(db).list())).toEqual(
      signatureSeed(now)
    )
  })
})
