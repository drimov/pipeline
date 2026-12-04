import { describe, expect, it } from "vite-plus/test"

import { historyEntrySeed } from "@/data/fakes/history-entry.seed"
import { personSeed } from "@/data/fakes/person.seed"
import { signatureSeed } from "@/data/fakes/signature.seed"
import {
  createSignatureRepository,
  type Signature
} from "@/data/signature.repository"
import { createInMemorySignatureRepository } from "@/data/signature.repository.fake"

const now = new Date(2026, 11, 4, 10, 0)
const people = personSeed(now)

describe.each([
  ["application", createSignatureRepository],
  ["fake", createInMemorySignatureRepository]
] as const)("SignatureRepository (%s)", (_, create) => {
  it("liste les signatures d'une personne par date et les modifie", async () => {
    const signature = (id: string, signedOn: string): Signature => ({
      id,
      personId: "p",
      signedOn,
      amount: 100,
      source: null
    })
    const repository = create([
      signature("b", "2026-12-02"),
      signature("a", "2026-03-02")
    ])
    await repository.create({
      personId: "q",
      signedOn: "2026-01-01",
      amount: null,
      source: "referral"
    })

    expect((await repository.listByPerson("p")).map((row) => row.id)).toEqual([
      "a",
      "b"
    ])
    expect((await repository.update("a", { amount: 5 })).amount).toBe(5)
    expect(await repository.list()).toHaveLength(3)
  })
})

describe("Données de démonstration", () => {
  it("relient l'historique et les signatures à des personnes existantes", () => {
    const ids = new Set(people.map((person) => person.id))
    for (const entry of historyEntrySeed(now))
      expect(ids).toContain(entry.personId)
    for (const signature of signatureSeed(now))
      expect(ids).toContain(signature.personId)
  })

  it("couvrent en retard, aujourd'hui, refus, archivage et signature du mois", () => {
    expect(people.some((person) => person.followUpDate === "2026-12-01")).toBe(
      true
    )
    expect(
      people.filter((person) => person.followUpDate === "2026-12-04").length
    ).toBeGreaterThan(1)
    expect(people.some((person) => person.refusalReason)).toBe(true)
    expect(people.some((person) => person.archivedAt)).toBe(true)
    expect(
      signatureSeed(now).some(
        (signature) => signature.signedOn === "2026-12-04"
      )
    ).toBe(true)
  })
})
