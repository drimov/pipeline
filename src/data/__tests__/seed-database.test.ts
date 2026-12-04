import { describe, expect, it } from "vite-plus/test"

import { openDatabase } from "@/data/db"
import { historyEntrySeed } from "@/data/fakes/history-entry.seed"
import { personSeed, seedIds } from "@/data/fakes/person.seed"
import { signatureSeed } from "@/data/fakes/signature.seed"
import {
  createHistoryEntryRepository,
  newestFirst
} from "@/data/history-entry.repository"
import { createPersonRepository } from "@/data/person.repository"
import { seedDatabase } from "@/data/seed-database"
import { createSignatureRepository } from "@/data/signature.repository"

const now = new Date(2026, 11, 4, 10, 0)

describe("Chargement des données de démonstration", () => {
  it("charge les personnes et leur historique dans une base vide", async () => {
    const db = openDatabase(":memory:")

    seedDatabase(db, now)

    expect(await createPersonRepository(db).list()).toEqual(personSeed(now))
    expect(
      await createHistoryEntryRepository(db).listByPerson(seedIds.hugo)
    ).toEqual(
      newestFirst(
        historyEntrySeed(now).filter((entry) => entry.personId === seedIds.hugo)
      )
    )
    expect(await createHistoryEntryRepository(db).list()).toHaveLength(
      historyEntrySeed(now).length
    )
  })

  it("remplace les données au lieu de les dupliquer", async () => {
    const db = openDatabase(":memory:")
    await createPersonRepository(db).create({
      ...personSeed(now)[0]!,
      firstName: "Ancienne"
    })

    seedDatabase(db, now)
    seedDatabase(db, now)

    expect(await createPersonRepository(db).list()).toHaveLength(
      personSeed(now).length
    )
    expect(await createHistoryEntryRepository(db).list()).toHaveLength(
      historyEntrySeed(now).length
    )
  })

  it("charge les signatures, sans les dupliquer", async () => {
    const db = openDatabase(":memory:")

    seedDatabase(db, now)
    seedDatabase(db, now)

    expect(await createSignatureRepository(db).list()).toEqual(
      signatureSeed(now)
    )
  })
})
