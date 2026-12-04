import { eq } from "drizzle-orm"
import { describe, expect, it } from "vite-plus/test"

import { openDatabase } from "@/data/db"
import {
  createHistoryEntryRepository,
  type NewHistoryEntry
} from "@/data/history-entry.repository"
import { createInMemoryHistoryEntryRepository } from "@/data/history-entry.repository.fake"
import {
  createPersonRepository,
  type NewPerson
} from "@/data/person.repository"
import { createInMemoryPersonRepository } from "@/data/person.repository.fake"
import { people } from "@/data/schema"

const person: NewPerson = {
  type: "prospect",
  firstName: "Léa",
  lastName: "Roy",
  company: null,
  phone: "06 12 34 56 78",
  email: null,
  source: null,
  referredBy: null,
  about: null,
  clientSince: null,
  stage: "to-contact",
  amount: null,
  refusalReason: null,
  refusedOn: null,
  followUpReason: null,
  followUpDate: null,
  followUpTime: null,
  followUpDoneOn: null,
  archivedAt: null,
  createdAt: new Date("2026-12-04T09:00:00Z")
}

describe.each([
  [
    "fake",
    () => {
      const history = createInMemoryHistoryEntryRepository()
      return { people: createInMemoryPersonRepository(history), history }
    }
  ],
  [
    "Drizzle",
    () => {
      const db = openDatabase(":memory:")
      return {
        people: createPersonRepository(db),
        history: createHistoryEntryRepository(db)
      }
    }
  ]
])("HistoryEntryRepository (%s)", (_, createRepositories) => {
  async function setup() {
    const repositories = createRepositories()
    const lea = await repositories.people.create(person)
    const hugo = await repositories.people.create({
      ...person,
      firstName: "Hugo"
    })
    const entry = (
      personId: string,
      date: string,
      text: string
    ): NewHistoryEntry => ({
      personId,
      date,
      kind: "note",
      text,
      reason: null
    })
    return { ...repositories, lea, hugo, entry }
  }

  it("renvoie un historique vide sur une base neuve", async () => {
    const { history, lea } = await setup()

    expect(await history.list()).toEqual([])
    expect(await history.listByPerson(lea.id)).toEqual([])
  })

  it("crée une entrée avec un id et garde chaque champ", async () => {
    const { history, lea } = await setup()
    const refused: NewHistoryEntry = {
      personId: lea.id,
      date: "2026-12-04",
      kind: "refused",
      text: "Pas intéressé · Prix",
      reason: "price"
    }

    const created = await history.create(refused)

    expect(created).toEqual({ ...refused, id: expect.any(String) })
    expect(await history.list()).toEqual([created])
  })

  it("liste l'historique d'une personne du plus récent au plus ancien", async () => {
    const { history, lea, hugo, entry } = await setup()
    await history.create(entry(lea.id, "2026-12-01", "ancien"))
    await history.create(entry(lea.id, "2026-12-03", "récent"))
    await history.create(entry(hugo.id, "2026-12-03", "autre"))
    await history.create(entry(lea.id, "2026-12-03", "ajouté"))

    expect((await history.listByPerson(lea.id)).map((row) => row.text)).toEqual(
      ["ajouté", "récent", "ancien"]
    )
  })

  it("supprime une entrée", async () => {
    const { history, lea, entry } = await setup()
    const kept = await history.create(entry(lea.id, "2026-12-01", "gardé"))
    const removed = await history.create(entry(lea.id, "2026-12-02", "retiré"))

    await history.remove(removed.id)

    expect(await history.list()).toEqual([kept])
  })
})

describe("HistoryEntryRepository (Drizzle, suppression en cascade)", () => {
  it("supprime l'historique avec sa personne", async () => {
    const db = openDatabase(":memory:")
    const lea = await createPersonRepository(db).create(person)
    const history = createHistoryEntryRepository(db)
    await history.create({
      personId: lea.id,
      date: "2026-12-04",
      kind: "created",
      text: "Ajouté",
      reason: null
    })

    db.delete(people).where(eq(people.id, lea.id)).run()

    expect(await history.list()).toEqual([])
  })
})
