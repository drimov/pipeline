import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { Effect, Layer } from "effect"
import { describe, expect, it } from "vite-plus/test"

import { fakeRepositories } from "@/data/__tests__/fake-repositories"
import { openDatabase, type Database } from "@/data/db"
import {
  makeHistoryEntryRepository,
  type PersonEntry
} from "@/data/history-entry.repository"
import {
  PersonRepository,
  makePersonRepository,
  type NewPerson
} from "@/data/person.repository"
import { makeSignatureRepository } from "@/data/signature.repository"

const run = <A>(effect: Effect.Effect<A>) => Effect.runPromise(effect)

const repositoryOf = (layer: Layer.Layer<PersonRepository>) =>
  Effect.runSync(Effect.provide(PersonRepository, layer))

const drizzleLayer = (db: Database) =>
  Layer.sync(PersonRepository, () => makePersonRepository(db))

const lea: NewPerson = {
  type: "prospect",
  firstName: "Léa",
  lastName: "Roy",
  company: "Atelier Roy",
  phone: "06 12 34 56 78",
  email: null,
  source: "referral",
  referredBy: "Hugo Faure",
  about: null,
  clientSince: null,
  stage: "to-contact",
  amount: null,
  refusalReason: null,
  refusedOn: null,
  followUpReason: "Premier appel",
  followUpDate: "2026-12-04",
  followUpTime: null,
  followUpDoneOn: null,
  archivedAt: null,
  createdAt: new Date("2026-12-04T09:00:00Z")
}

const edited: PersonEntry = {
  date: "2026-12-04",
  kind: "edited",
  text: "Coordonnées modifiées",
  reason: null
}

const hugo: NewPerson = {
  ...lea,
  type: "client",
  firstName: "Hugo",
  lastName: "Faure",
  company: null,
  phone: null,
  email: "hugo@faure.fr",
  source: null,
  referredBy: null,
  clientSince: "2025-03",
  stage: null,
  followUpReason: null,
  followUpDate: null,
  createdAt: new Date("2026-12-01T09:00:00Z")
}

describe.each([
  ["fake", () => fakeRepositories().people],
  [
    "Drizzle",
    async () => repositoryOf(drizzleLayer(await openDatabase(":memory:")))
  ]
])("PersonRepository (%s)", (_, createRepository) => {
  it("renvoie une liste vide sur une base neuve", async () => {
    expect(await run((await createRepository()).list())).toEqual([])
  })

  it("crée une personne avec un id et garde chaque champ", async () => {
    const repository = await createRepository()

    const created = await run(repository.create(lea))

    expect(created).toEqual({ ...lea, id: expect.any(String) })
    expect(await run(repository.get(created.id))).toEqual(created)
  })

  it("liste les personnes dans l'ordre d'ajout", async () => {
    const repository = await createRepository()
    const first = await run(repository.create(lea))
    const second = await run(repository.create(hugo))

    expect(await run(repository.list())).toEqual([first, second])
  })

  it("ne trouve pas une personne inconnue", async () => {
    expect(await run((await createRepository()).get("inconnu"))).toBeUndefined()
  })

  it("modifie une personne et renvoie la version à jour", async () => {
    const repository = await createRepository()
    const created = await run(repository.create(lea))

    const updated = await run(
      repository.update(created.id, {
        stage: "negotiation",
        amount: 1200,
        company: null
      })
    )

    expect(updated).toEqual({
      ...created,
      stage: "negotiation",
      amount: 1200,
      company: null
    })
    expect(await run(repository.get(created.id))).toEqual(updated)
  })

  it("renvoie la personne inchangée pour une modification vide", async () => {
    const repository = await createRepository()
    const created = await run(repository.create(lea))

    expect(await run(repository.update(created.id, {}))).toEqual(created)
  })

  it("refuse de modifier une personne inconnue", async () => {
    const repository = await createRepository()

    await expect(
      run(repository.update("inconnu", { amount: 1 }))
    ).rejects.toThrow()
    await expect(run(repository.update("inconnu", {}))).rejects.toThrow()
  })

  it("ne laisse pas modifier ses lignes de l'extérieur", async () => {
    const repository = await createRepository()
    const created = await run(repository.create(lea))

    created.firstName = "Autre"
    const [listed] = await run(repository.list())
    listed!.lastName = "Autre"

    expect(await run(repository.get(created.id))).toMatchObject({
      firstName: "Léa",
      lastName: "Roy"
    })
  })
})

describe.each([
  ["fake", fakeRepositories],
  [
    "Drizzle",
    async () => {
      const db = await openDatabase(":memory:")
      return {
        people: makePersonRepository(db),
        history: makeHistoryEntryRepository(db)
      }
    }
  ]
])("PersonRepository avec historique (%s)", (_, createRepositories) => {
  it("crée une personne avec son entrée d'historique", async () => {
    const { people, history } = await createRepositories()

    const created = await run(
      people.create(lea, {
        ...edited,
        kind: "created",
        text: "Ajouté"
      })
    )

    expect(created).toEqual({ ...lea, id: expect.any(String) })
    expect(await run(history.listByPerson(created.id))).toEqual([
      {
        id: expect.any(String),
        personId: created.id,
        date: "2026-12-04",
        kind: "created",
        text: "Ajouté",
        reason: null
      }
    ])
  })

  it("modifie une personne avec son entrée d'historique", async () => {
    const { people, history } = await createRepositories()
    const created = await run(people.create(lea))

    const updated = await run(
      people.update(created.id, { phone: "07 00 00 00 00" }, edited)
    )
    const unchanged = await run(people.update(created.id, {}, edited))

    expect(updated).toEqual({ ...created, phone: "07 00 00 00 00" })
    expect(unchanged).toEqual(updated)
    expect(await run(history.listByPerson(created.id))).toMatchObject([
      { personId: created.id, kind: "edited" },
      { personId: created.id, kind: "edited" }
    ])
    await expect(run(people.update("inconnu", {}, edited))).rejects.toThrow()
  })

  it("modifie une personne avec plusieurs entrées d'historique, la dernière en tête", async () => {
    const { people, history } = await createRepositories()
    const created = await run(people.create(lea))

    await run(
      people.update(created.id, { stage: "in-discussion" }, [
        { ...edited, kind: "stage", text: "Passé en En discussion" },
        { ...edited, kind: "note", text: "Intéressée, rappeler lundi" }
      ])
    )

    expect(await run(history.listByPerson(created.id))).toMatchObject([
      {
        personId: created.id,
        kind: "note",
        text: "Intéressée, rappeler lundi"
      },
      { personId: created.id, kind: "stage", text: "Passé en En discussion" }
    ])
  })

  it("modifie une personne et retire une de ses entrées d'historique ensemble", async () => {
    const { people, history } = await createRepositories()
    const created = await run(people.create(lea))
    await run(
      people.update(created.id, { followUpDoneOn: "2026-12-04" }, [
        edited,
        { ...edited, kind: "call-done", text: "Appel passé" }
      ])
    )
    const [call] = await run(history.listByPerson(created.id))

    const updated = await run(
      people.update(
        created.id,
        { followUpDoneOn: null },
        undefined,
        undefined,
        call?.id
      )
    )

    expect(updated.followUpDoneOn).toBeNull()
    expect(await run(history.listByPerson(created.id))).toMatchObject([
      { personId: created.id, kind: "edited" }
    ])
  })
})

describe("PersonRepository avec historique (Drizzle, transaction)", () => {
  const broken = { ...edited, date: null } as unknown as PersonEntry

  it("n'écrit ni la personne ni la modification si l'entrée d'historique échoue", async () => {
    const db = await openDatabase(":memory:")
    const people = makePersonRepository(db)
    const history = makeHistoryEntryRepository(db)
    const created = await run(people.create(lea))

    await expect(run(people.create(hugo, broken))).rejects.toThrow()
    await expect(
      run(people.update(created.id, { phone: "07 00 00 00 00" }, broken))
    ).rejects.toThrow()

    expect(await run(people.list())).toEqual([created])
    expect(await run(history.list())).toEqual([])
  })
})

describe("PersonRepository (Drizzle, fichier)", () => {
  it("relit la personne après réouverture de la base", async () => {
    const folder = mkdtempSync(join(tmpdir(), "pipeline-"))
    const path = join(folder, "test.db")
    try {
      const first = await openDatabase(`file:${path}`)
      const created = await run(repositoryOf(drizzleLayer(first)).create(lea))
      first.$client.close()

      const second = await openDatabase(`file:${path}`)
      expect(await run(repositoryOf(drizzleLayer(second)).list())).toEqual([
        created
      ])
      second.$client.close()
    } finally {
      globalThis.gc?.()
      await new Promise((resolve) => setTimeout(resolve, 0))
      rmSync(folder, { recursive: true, force: true })
    }
  })
})

const signedEntry: PersonEntry = {
  date: "2026-12-04",
  kind: "signed",
  text: "Signé, devient client",
  reason: null
}

const signature = {
  signedOn: "2026-12-04",
  amount: 4800,
  source: "referral" as const
}

describe.each([
  ["fake", fakeRepositories],
  [
    "Drizzle",
    async () => {
      const db = await openDatabase(":memory:")
      return {
        people: makePersonRepository(db),
        history: makeHistoryEntryRepository(db),
        signatures: makeSignatureRepository(db)
      }
    }
  ]
])("PersonRepository avec signature (%s)", (_, createRepositories) => {
  it("écrit la personne, son entrée et sa signature ensemble", async () => {
    const { people, history, signatures } = await createRepositories()
    const created = await run(people.create(lea))

    const updated = await run(
      people.update(
        created.id,
        { type: "client", stage: "signed" },
        signedEntry,
        { create: signature }
      )
    )

    expect(updated).toMatchObject({ type: "client", stage: "signed" })
    expect(await run(history.listByPerson(created.id))).toMatchObject([
      { kind: "signed", text: "Signé, devient client" }
    ])
    expect(await run(signatures.listByPerson(created.id))).toEqual([
      { ...signature, personId: created.id, id: expect.any(String) }
    ])
  })

  it("modifie la personne et sa signature ensemble", async () => {
    const { people, signatures } = await createRepositories()
    const created = await run(people.create(lea))
    await run(people.update(created.id, {}, signedEntry, { create: signature }))
    const [current] = await run(signatures.listByPerson(created.id))

    await run(
      people.update(created.id, { amount: 6000 }, undefined, {
        update: current!.id,
        patch: { amount: 6000 }
      })
    )

    expect((await run(people.get(created.id)))?.amount).toBe(6000)
    expect(await run(signatures.listByPerson(created.id))).toEqual([
      { ...current, amount: 6000 }
    ])
  })
})

describe("PersonRepository avec signature (Drizzle, transaction)", () => {
  it("n'écrit ni la personne ni son entrée si la signature échoue", async () => {
    const db = await openDatabase(":memory:")
    const people = makePersonRepository(db)
    const history = makeHistoryEntryRepository(db)
    const signatures = makeSignatureRepository(db)
    const created = await run(people.create(lea))
    const broken = {
      ...signature,
      signedOn: null
    } as unknown as typeof signature

    await expect(
      run(
        people.update(created.id, { stage: "signed" }, signedEntry, {
          create: broken
        })
      )
    ).rejects.toThrow()

    expect(await run(people.get(created.id))).toEqual(created)
    expect(await run(history.list())).toEqual([])
    expect(await run(signatures.list())).toEqual([])
  })
})
