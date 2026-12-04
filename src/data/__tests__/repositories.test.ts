import { DateTime, Effect, Layer, type Context } from "effect"
import { describe, expect, it } from "vite-plus/test"

import { historyEntrySeed } from "@/data/fakes/history-entry.seed"
import { personSeed } from "@/data/fakes/person.seed"
import { signatureSeed } from "@/data/fakes/signature.seed"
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

describe("Couche des signatures de l'application", () => {
  it("sert les données de démonstration du jour local", async () => {
    const signatures = await run(
      Effect.gen(function* () {
        return yield* (yield* SignatureRepository).list()
      }).pipe(
        Effect.provide(
          signatureRepositoryLayer.pipe(
            Layer.provide(DateTime.layerCurrentZone(now.zone))
          )
        )
      )
    )

    expect(signatures.length).toBeGreaterThan(0)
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
