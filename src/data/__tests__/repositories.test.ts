import { DateTime } from "effect"
import { describe, expect, it } from "vite-plus/test"

import { historyEntrySeed } from "@/data/fakes/history-entry.seed"
import { personSeed } from "@/data/fakes/person.seed"
import { signatureSeed } from "@/data/fakes/signature.seed"
const now = DateTime.makeZonedUnsafe(
  { year: 2026, month: 12, day: 4, hour: 10 },
  { timeZone: "Europe/Paris", adjustForTimeZone: true }
)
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
