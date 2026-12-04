import { describe, expect, it } from "vite-plus/test"

import { historyEntrySeed } from "@/data/fakes/history-entry.seed"
import { personSeed } from "@/data/fakes/person.seed"
import { signatureSeed } from "@/data/fakes/signature.seed"
const now = new Date(2026, 11, 4, 10, 0)
const people = personSeed(now)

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
