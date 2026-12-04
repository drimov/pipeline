import { describe, expect, it } from "vite-plus/test"

import { historyEntrySeed } from "@/data/fakes/history-entry.seed"
import { personSeed } from "@/data/fakes/person.seed"
import { signatureSeed } from "@/data/fakes/signature.seed"
import {
  createHistoryEntryRepository,
  type HistoryEntry
} from "@/data/history-entry.repository"
import { createInMemoryHistoryEntryRepository } from "@/data/history-entry.repository.fake"
import { createPersonRepository, type Person } from "@/data/person.repository"
import { createInMemoryPersonRepository } from "@/data/person.repository.fake"
import {
  createSignatureRepository,
  type Signature
} from "@/data/signature.repository"
import { createInMemorySignatureRepository } from "@/data/signature.repository.fake"

const now = new Date(2026, 11, 4, 10, 0)
const people = personSeed(now)

describe.each([
  ["application", createPersonRepository],
  ["fake", createInMemoryPersonRepository]
] as const)("PersonRepository (%s)", (_, create) => {
  it("liste, lit, crée et modifie sans exposer ses lignes", async () => {
    const repository = create(people.slice(0, 2))
    const [first] = await repository.list()
    const { id: _id, ...input } = first as Person

    const created = await repository.create({ ...input, firstName: "Léa" })
    const updated = await repository.update(created.id, { amount: 100 })
    updated.amount = 999

    expect(await repository.list()).toHaveLength(3)
    expect((await repository.get(created.id))?.amount).toBe(100)
    expect(await repository.get("inconnu")).toBeUndefined()
    await expect(repository.update("inconnu", {})).rejects.toThrow()
  })
})

describe.each([
  ["application", createHistoryEntryRepository],
  ["fake", createInMemoryHistoryEntryRepository]
] as const)("HistoryEntryRepository (%s)", (_, create) => {
  it("liste l'historique d'une personne du plus récent au plus ancien", async () => {
    const entry = (date: string, text: string): HistoryEntry => ({
      id: text,
      personId: "p",
      date,
      kind: "note",
      text,
      reason: null
    })
    const repository = create([
      entry("2026-12-01", "ancien"),
      entry("2026-12-03", "récent"),
      { ...entry("2026-12-03", "autre"), personId: "q" }
    ])
    const added = await repository.create({
      personId: "p",
      date: "2026-12-03",
      kind: "note",
      text: "ajouté",
      reason: null
    })

    expect((await repository.listByPerson("p")).map((row) => row.text)).toEqual(
      ["ajouté", "récent", "ancien"]
    )
    await repository.remove(added.id)
    expect(await repository.list()).toHaveLength(3)
  })
})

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
