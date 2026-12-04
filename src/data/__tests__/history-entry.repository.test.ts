import { eq } from "drizzle-orm"
import { Effect, Layer } from "effect"
import { describe, expect, it } from "vite-plus/test"

import { openDatabase } from "@/data/db"
import {
  HistoryEntryRepository,
  makeHistoryEntryRepository,
  type NewHistoryEntry
} from "@/data/history-entry.repository"
import { historyEntryRepositoryFake } from "@/data/history-entry.repository.fake"
import {
  PersonRepository,
  makePersonRepository,
  type NewPerson
} from "@/data/person.repository"
import { personRepositoryFake } from "@/data/person.repository.fake"
import { people } from "@/data/schema"

const run = <A>(effect: Effect.Effect<A>) => Effect.runPromise(effect)

const fakeRepositories = () =>
  Effect.runSync(
    Effect.gen(function* () {
      return {
        people: yield* PersonRepository,
        history: yield* HistoryEntryRepository
      }
    }).pipe(
      Effect.provide(
        personRepositoryFake().pipe(
          Layer.provideMerge(historyEntryRepositoryFake())
        )
      )
    )
  )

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
  ["fake", fakeRepositories],
  [
    "Drizzle",
    () => {
      const db = openDatabase(":memory:")
      return {
        people: makePersonRepository(db),
        history: makeHistoryEntryRepository(db)
      }
    }
  ]
])("HistoryEntryRepository (%s)", (_, createRepositories) => {
  async function setup() {
    const repositories = createRepositories()
    const lea = await run(repositories.people.create(person))
    const hugo = await run(
      repositories.people.create({
        ...person,
        firstName: "Hugo"
      })
    )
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

    expect(await run(history.list())).toEqual([])
    expect(await run(history.listByPerson(lea.id))).toEqual([])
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

    const created = await run(history.create(refused))

    expect(created).toEqual({ ...refused, id: expect.any(String) })
    expect(await run(history.list())).toEqual([created])
  })

  it("liste l'historique d'une personne du plus récent au plus ancien", async () => {
    const { history, lea, hugo, entry } = await setup()
    await run(history.create(entry(lea.id, "2026-12-01", "ancien")))
    await run(history.create(entry(lea.id, "2026-12-03", "récent")))
    await run(history.create(entry(hugo.id, "2026-12-03", "autre")))
    await run(history.create(entry(lea.id, "2026-12-03", "ajouté")))

    expect(
      (await run(history.listByPerson(lea.id))).map((row) => row.text)
    ).toEqual(["ajouté", "récent", "ancien"])
  })

  it("supprime une entrée", async () => {
    const { history, lea, entry } = await setup()
    const kept = await run(history.create(entry(lea.id, "2026-12-01", "gardé")))
    const removed = await run(
      history.create(entry(lea.id, "2026-12-02", "retiré"))
    )

    await run(history.remove(removed.id))

    expect(await run(history.list())).toEqual([kept])
  })
})

describe("HistoryEntryRepository (Drizzle, suppression en cascade)", () => {
  it("supprime l'historique avec sa personne", async () => {
    const db = openDatabase(":memory:")
    const lea = await run(makePersonRepository(db).create(person))
    const history = makeHistoryEntryRepository(db)
    await run(
      history.create({
        personId: lea.id,
        date: "2026-12-04",
        kind: "created",
        text: "Ajouté",
        reason: null
      })
    )

    db.delete(people).where(eq(people.id, lea.id)).run()

    expect(await run(history.list())).toEqual([])
  })
})
