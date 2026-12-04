import { DateTime, Effect, Layer, type Context } from "effect"
import { describe, expect, it } from "vite-plus/test"

import { historyEntrySeed } from "@/data/fakes/history-entry.seed"
import { personSeed } from "@/data/fakes/person.seed"
import { signatureSeed } from "@/data/fakes/signature.seed"
import {
  HistoryEntryRepository,
  historyEntryRepositoryLayer,
  makeHistoryEntryRepository,
  type HistoryEntry
} from "@/data/history-entry.repository"
import { historyEntryRepositoryFake } from "@/data/history-entry.repository.fake"
import {
  PersonRepository,
  makePersonRepository,
  personRepositoryLayer,
  type Person
} from "@/data/person.repository"
import { personRepositoryFake } from "@/data/person.repository.fake"
import {
  SignatureRepository,
  makeSignatureRepository,
  signatureRepositoryLayer,
  type Signature
} from "@/data/signature.repository"
import { signatureRepositoryFake } from "@/data/signature.repository.fake"

const now = DateTime.makeZonedUnsafe(
  { year: 2026, month: 12, day: 4, hour: 10 },
  { timeZone: "Europe/Paris", adjustForTimeZone: true }
)
const people = personSeed(now)

const serviceOf = <I, S>(key: Context.Key<I, S>, layer: Layer.Layer<I>) =>
  Effect.runSync(Effect.provide(key, layer))

const run = <A>(effect: Effect.Effect<A>) => Effect.runPromise(effect)

describe.each([
  [
    "application",
    (rows: readonly Person[]) =>
      Layer.sync(PersonRepository, () => makePersonRepository(rows))
  ],
  ["fake", personRepositoryFake]
] as const)("PersonRepository (%s)", (_, layer) => {
  it("liste, lit, crée et modifie sans exposer ses lignes", async () => {
    const repository = serviceOf(PersonRepository, layer(people.slice(0, 2)))
    const [first] = await run(repository.list())
    const { id: _id, ...input } = first as Person

    const created = await run(repository.create({ ...input, firstName: "Léa" }))
    const updated = await run(repository.update(created.id, { amount: 100 }))
    updated.amount = 999

    expect(await run(repository.list())).toHaveLength(3)
    expect((await run(repository.get(created.id)))?.amount).toBe(100)
    expect(await run(repository.get("inconnu"))).toBeUndefined()
    await expect(run(repository.update("inconnu", {}))).rejects.toThrow()
  })
})

describe.each([
  [
    "application",
    (rows: readonly HistoryEntry[]) =>
      Layer.sync(HistoryEntryRepository, () => makeHistoryEntryRepository(rows))
  ],
  ["fake", historyEntryRepositoryFake]
] as const)("HistoryEntryRepository (%s)", (_, layer) => {
  it("liste l'historique d'une personne du plus récent au plus ancien", async () => {
    const entry = (date: string, text: string): HistoryEntry => ({
      id: text,
      personId: "p",
      date,
      kind: "note",
      text,
      reason: null
    })
    const repository = serviceOf(
      HistoryEntryRepository,
      layer([
        entry("2026-12-01", "ancien"),
        entry("2026-12-03", "récent"),
        { ...entry("2026-12-03", "autre"), personId: "q" }
      ])
    )
    const added = await run(
      repository.create({
        personId: "p",
        date: "2026-12-03",
        kind: "note",
        text: "ajouté",
        reason: null
      })
    )

    expect(
      (await run(repository.listByPerson("p"))).map((row) => row.text)
    ).toEqual(["ajouté", "récent", "ancien"])
    await run(repository.remove(added.id))
    expect(await run(repository.list())).toHaveLength(3)
  })
})

describe.each([
  [
    "application",
    (rows: readonly Signature[]) =>
      Layer.sync(SignatureRepository, () => makeSignatureRepository(rows))
  ],
  ["fake", signatureRepositoryFake]
] as const)("SignatureRepository (%s)", (_, layer) => {
  it("liste les signatures d'une personne par date et les modifie", async () => {
    const signature = (id: string, signedOn: string): Signature => ({
      id,
      personId: "p",
      signedOn,
      amount: 100,
      source: null
    })
    const repository = serviceOf(
      SignatureRepository,
      layer([signature("b", "2026-12-02"), signature("a", "2026-03-02")])
    )
    await run(
      repository.create({
        personId: "q",
        signedOn: "2026-01-01",
        amount: null,
        source: "referral"
      })
    )

    expect(
      (await run(repository.listByPerson("p"))).map((row) => row.id)
    ).toEqual(["a", "b"])
    expect((await run(repository.update("a", { amount: 5 }))).amount).toBe(5)
    expect(await run(repository.list())).toHaveLength(3)
  })
})

describe("Couches de l'application", () => {
  it("servent les données de démonstration du jour local", async () => {
    const services = Layer.mergeAll(
      personRepositoryLayer,
      historyEntryRepositoryLayer,
      signatureRepositoryLayer
    ).pipe(Layer.provide(DateTime.layerCurrentZone(now.zone)))
    const counts = await run(
      Effect.gen(function* () {
        return [
          (yield* (yield* PersonRepository).list()).length,
          (yield* (yield* HistoryEntryRepository).list()).length,
          (yield* (yield* SignatureRepository).list()).length
        ]
      }).pipe(Effect.provide(services))
    )

    expect(counts.every((count) => count > 0)).toBe(true)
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
