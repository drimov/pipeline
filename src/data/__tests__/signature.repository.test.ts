import { Effect } from "effect"
import { describe, expect, it } from "vite-plus/test"

import { fakeRepositories } from "@/data/__tests__/fake-repositories"
import { openDatabase } from "@/data/db"
import { makePersonRepository, type NewPerson } from "@/data/person.repository"
import {
  makeSignatureRepository,
  type NewSignature
} from "@/data/signature.repository"

const run = <A>(effect: Effect.Effect<A>) => Effect.runPromise(effect)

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
  ["fake", fakeRepositories],
  [
    "Drizzle",
    async () => {
      const db = await openDatabase(":memory:")
      return {
        people: makePersonRepository(db),
        signatures: makeSignatureRepository(db)
      }
    }
  ]
])("SignatureRepository (%s)", (_, createRepositories) => {
  async function setup() {
    const repositories = await createRepositories()
    const camille = await run(repositories.people.create(person))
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

    expect(await run(signatures.list())).toEqual([])
  })

  it("crée une signature avec un id et garde chaque champ", async () => {
    const { signatures, signature } = await setup()

    const created = await run(
      signatures.create({
        ...signature("2026-12-04"),
        amount: null,
        source: null
      })
    )

    expect(created).toEqual({
      ...signature("2026-12-04"),
      amount: null,
      source: null,
      id: expect.any(String)
    })
    expect(await run(signatures.list())).toEqual([created])
  })

  it("liste les signatures d'une personne de la plus ancienne à la plus récente", async () => {
    const { signatures, signature, camille, people } = await setup()
    const other = await run(people.create({ ...person, firstName: "Hugo" }))
    const recent = await run(signatures.create(signature("2026-12-04")))
    const old = await run(signatures.create(signature("2026-03-12")))
    await run(
      signatures.create({ ...signature("2026-05-12"), personId: other.id })
    )

    expect(await run(signatures.listByPerson(camille.id))).toEqual([
      old,
      recent
    ])
  })

  it("modifie une signature et renvoie la version à jour", async () => {
    const { signatures, signature } = await setup()
    const created = await run(signatures.create(signature("2026-12-04")))

    const updated = await run(
      signatures.update(created.id, {
        signedOn: "2026-11-28",
        amount: 6000
      })
    )

    expect(updated).toEqual({
      ...created,
      signedOn: "2026-11-28",
      amount: 6000
    })
    expect(await run(signatures.list())).toEqual([updated])
    await expect(
      run(signatures.update("inconnue", { amount: 1 }))
    ).rejects.toThrow()
  })
})
