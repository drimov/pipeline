import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { describe, expect, it } from "vite-plus/test"

import { openDatabase } from "@/data/db"
import {
  createHistoryEntryRepository,
  type PersonEntry
} from "@/data/history-entry.repository"
import { createInMemoryHistoryEntryRepository } from "@/data/history-entry.repository.fake"
import {
  createPersonRepository,
  type NewPerson
} from "@/data/person.repository"
import { createInMemoryPersonRepository } from "@/data/person.repository.fake"
import { createSignatureRepository } from "@/data/signature.repository"
import { createInMemorySignatureRepository } from "@/data/signature.repository.fake"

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
  [
    "fake",
    () => createInMemoryPersonRepository(createInMemoryHistoryEntryRepository())
  ],
  ["Drizzle", () => createPersonRepository(openDatabase(":memory:"))]
])("PersonRepository (%s)", (_, createRepository) => {
  it("renvoie une liste vide sur une base neuve", async () => {
    expect(await createRepository().list()).toEqual([])
  })

  it("crée une personne avec un id et garde chaque champ", async () => {
    const repository = createRepository()

    const created = await repository.create(lea)

    expect(created).toEqual({ ...lea, id: expect.any(String) })
    expect(await repository.get(created.id)).toEqual(created)
  })

  it("liste les personnes dans l'ordre d'ajout", async () => {
    const repository = createRepository()
    const first = await repository.create(lea)
    const second = await repository.create(hugo)

    expect(await repository.list()).toEqual([first, second])
  })

  it("ne trouve pas une personne inconnue", async () => {
    expect(await createRepository().get("inconnu")).toBeUndefined()
  })

  it("modifie une personne et renvoie la version à jour", async () => {
    const repository = createRepository()
    const created = await repository.create(lea)

    const updated = await repository.update(created.id, {
      stage: "negotiation",
      amount: 1200,
      company: null
    })

    expect(updated).toEqual({
      ...created,
      stage: "negotiation",
      amount: 1200,
      company: null
    })
    expect(await repository.get(created.id)).toEqual(updated)
  })

  it("renvoie la personne inchangée pour une modification vide", async () => {
    const repository = createRepository()
    const created = await repository.create(lea)

    expect(await repository.update(created.id, {})).toEqual(created)
  })

  it("refuse de modifier une personne inconnue", async () => {
    const repository = createRepository()

    await expect(repository.update("inconnu", { amount: 1 })).rejects.toThrow()
    await expect(repository.update("inconnu", {})).rejects.toThrow()
  })

  it("ne laisse pas modifier ses lignes de l'extérieur", async () => {
    const repository = createRepository()
    const created = await repository.create(lea)

    created.firstName = "Autre"
    const [listed] = await repository.list()
    listed!.lastName = "Autre"

    expect(await repository.get(created.id)).toMatchObject({
      firstName: "Léa",
      lastName: "Roy"
    })
  })
})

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
])("PersonRepository avec historique (%s)", (_, createRepositories) => {
  it("crée une personne avec son entrée d'historique", async () => {
    const { people, history } = createRepositories()

    const created = await people.create(lea, {
      ...edited,
      kind: "created",
      text: "Ajouté"
    })

    expect(created).toEqual({ ...lea, id: expect.any(String) })
    expect(await history.listByPerson(created.id)).toEqual([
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
    const { people, history } = createRepositories()
    const created = await people.create(lea)

    const updated = await people.update(
      created.id,
      { phone: "07 00 00 00 00" },
      edited
    )
    const unchanged = await people.update(created.id, {}, edited)

    expect(updated).toEqual({ ...created, phone: "07 00 00 00 00" })
    expect(unchanged).toEqual(updated)
    expect(await history.listByPerson(created.id)).toMatchObject([
      { personId: created.id, kind: "edited" },
      { personId: created.id, kind: "edited" }
    ])
    await expect(people.update("inconnu", {}, edited)).rejects.toThrow()
  })
})

describe("PersonRepository avec historique (Drizzle, transaction)", () => {
  const broken = { ...edited, date: null } as unknown as PersonEntry

  it("n'écrit ni la personne ni la modification si l'entrée d'historique échoue", async () => {
    const db = openDatabase(":memory:")
    const people = createPersonRepository(db)
    const history = createHistoryEntryRepository(db)
    const created = await people.create(lea)

    await expect(people.create(hugo, broken)).rejects.toThrow()
    await expect(
      people.update(created.id, { phone: "07 00 00 00 00" }, broken)
    ).rejects.toThrow()

    expect(await people.list()).toEqual([created])
    expect(await history.list()).toEqual([])
  })
})

describe("PersonRepository (Drizzle, fichier)", () => {
  it("relit la personne après réouverture de la base", async () => {
    const folder = mkdtempSync(join(tmpdir(), "pipeline-"))
    const path = join(folder, "test.db")
    try {
      const first = openDatabase(path)
      const created = await createPersonRepository(first).create(lea)
      first.$client.close()

      const second = openDatabase(path)
      expect(await createPersonRepository(second).list()).toEqual([created])
      second.$client.close()
    } finally {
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
  [
    "fake",
    () => {
      const history = createInMemoryHistoryEntryRepository()
      const signatures = createInMemorySignatureRepository()
      return {
        people: createInMemoryPersonRepository(history, [], signatures),
        history,
        signatures
      }
    }
  ],
  [
    "Drizzle",
    () => {
      const db = openDatabase(":memory:")
      return {
        people: createPersonRepository(db),
        history: createHistoryEntryRepository(db),
        signatures: createSignatureRepository(db)
      }
    }
  ]
])("PersonRepository avec signature (%s)", (_, createRepositories) => {
  it("écrit la personne, son entrée et sa signature ensemble", async () => {
    const { people, history, signatures } = createRepositories()
    const created = await people.create(lea)

    const updated = await people.update(
      created.id,
      { type: "client", stage: "signed" },
      signedEntry,
      { create: signature }
    )

    expect(updated).toMatchObject({ type: "client", stage: "signed" })
    expect(await history.listByPerson(created.id)).toMatchObject([
      { kind: "signed", text: "Signé, devient client" }
    ])
    expect(await signatures.listByPerson(created.id)).toEqual([
      { ...signature, personId: created.id, id: expect.any(String) }
    ])
  })

  it("modifie la personne et sa signature ensemble", async () => {
    const { people, signatures } = createRepositories()
    const created = await people.create(lea)
    await people.update(created.id, {}, signedEntry, { create: signature })
    const [current] = await signatures.listByPerson(created.id)

    await people.update(created.id, { amount: 6000 }, undefined, {
      update: current!.id,
      patch: { amount: 6000 }
    })

    expect((await people.get(created.id))?.amount).toBe(6000)
    expect(await signatures.listByPerson(created.id)).toEqual([
      { ...current, amount: 6000 }
    ])
  })
})

describe("PersonRepository avec signature (Drizzle, transaction)", () => {
  it("n'écrit ni la personne ni son entrée si la signature échoue", async () => {
    const db = openDatabase(":memory:")
    const people = createPersonRepository(db)
    const history = createHistoryEntryRepository(db)
    const signatures = createSignatureRepository(db)
    const created = await people.create(lea)
    const broken = {
      ...signature,
      signedOn: null
    } as unknown as typeof signature

    await expect(
      people.update(created.id, { stage: "signed" }, signedEntry, {
        create: broken
      })
    ).rejects.toThrow()

    expect(await people.get(created.id)).toEqual(created)
    expect(await history.list()).toEqual([])
    expect(await signatures.list()).toEqual([])
  })
})
