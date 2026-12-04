import { describe, expect, it } from "vite-plus/test"

import { openDatabase } from "@/data/db"
import { createInMemoryHistoryEntryRepository } from "@/data/history-entry.repository.fake"
import {
  createPersonRepository,
  type NewPerson
} from "@/data/person.repository"
import { createInMemoryPersonRepository } from "@/data/person.repository.fake"
import {
  createSignatureRepository,
  type NewSignature
} from "@/data/signature.repository"
import { createInMemorySignatureRepository } from "@/data/signature.repository.fake"

const person: NewPerson = {
  type: "client",
  firstName: "Camille",
  lastName: "Petit",
  company: null,
  phone: "06 12 34 56 78",
  email: null,
  source: "referral",
  referredBy: null,
  about: null,
  clientSince: "2026-12",
  stage: "signed",
  amount: 5600,
  refusalReason: null,
  refusedOn: null,
  followUpReason: null,
  followUpDate: null,
  followUpTime: null,
  followUpDoneOn: null,
  archivedAt: null,
  createdAt: new Date("2026-12-01T09:00:00Z")
}

describe.each([
  [
    "fake",
    () => ({
      people: createInMemoryPersonRepository(
        createInMemoryHistoryEntryRepository()
      ),
      signatures: createInMemorySignatureRepository()
    })
  ],
  [
    "Drizzle",
    () => {
      const db = openDatabase(":memory:")
      return {
        people: createPersonRepository(db),
        signatures: createSignatureRepository(db)
      }
    }
  ]
])("SignatureRepository (%s)", (_, createRepositories) => {
  async function setup() {
    const repositories = createRepositories()
    const camille = await repositories.people.create(person)
    const signature = (signedOn: string): NewSignature => ({
      personId: camille.id,
      signedOn,
      amount: 5600,
      source: "referral"
    })
    return { ...repositories, camille, signature }
  }

  it("renvoie une liste vide sur une base neuve", async () => {
    const { signatures } = await setup()

    expect(await signatures.list()).toEqual([])
  })

  it("crée une signature avec un id et garde chaque champ", async () => {
    const { signatures, signature } = await setup()

    const created = await signatures.create({
      ...signature("2026-12-04"),
      amount: null,
      source: null
    })

    expect(created).toEqual({
      ...signature("2026-12-04"),
      amount: null,
      source: null,
      id: expect.any(String)
    })
    expect(await signatures.list()).toEqual([created])
  })

  it("liste les signatures d'une personne de la plus ancienne à la plus récente", async () => {
    const { signatures, signature, camille, people } = await setup()
    const other = await people.create({ ...person, firstName: "Hugo" })
    const recent = await signatures.create(signature("2026-12-04"))
    const old = await signatures.create(signature("2026-03-12"))
    await signatures.create({ ...signature("2026-05-12"), personId: other.id })

    expect(await signatures.listByPerson(camille.id)).toEqual([old, recent])
  })

  it("modifie une signature et renvoie la version à jour", async () => {
    const { signatures, signature } = await setup()
    const created = await signatures.create(signature("2026-12-04"))

    const updated = await signatures.update(created.id, {
      signedOn: "2026-11-28",
      amount: 6000
    })

    expect(updated).toEqual({
      ...created,
      signedOn: "2026-11-28",
      amount: 6000
    })
    expect(await signatures.list()).toEqual([updated])
    await expect(signatures.update("inconnue", { amount: 1 })).rejects.toThrow()
  })
})
