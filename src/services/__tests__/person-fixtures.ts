import { DateTime, Layer, ManagedRuntime, type Effect } from "effect"
import { TestClock } from "effect/testing"

import type { HistoryEntry } from "@/data/history-entry.repository"
import { historyEntryRepositoryFake } from "@/data/history-entry.repository.fake"
import type { Person } from "@/data/person.repository"
import { personRepositoryFake } from "@/data/person.repository.fake"
import type { Signature } from "@/data/signature.repository"
import { signatureRepositoryFake } from "@/data/signature.repository.fake"

export type { Person } from "@/data/person.repository"
export { personSeed, seedIds } from "@/data/fakes/person.seed"

const timeZone = "Europe/Paris"

export const at = (parts: Partial<DateTime.DateTime.Parts>) =>
  DateTime.makeZonedUnsafe(parts, { timeZone, adjustForTimeZone: true })

export const now = at({ year: 2026, month: 12, day: 4, hour: 10 })
export const today = "2026-12-04"

let sequence = 0

export function person(overrides: Partial<Person> = {}): Person {
  sequence += 1
  return {
    id: `person-${sequence}`,
    type: "prospect",
    firstName: "Ana",
    lastName: `Durand ${sequence}`,
    company: null,
    phone: null,
    email: null,
    source: null,
    referredBy: null,
    about: null,
    clientSince: null,
    stage: "to-contact",
    amount: null,
    refusalReason: null,
    refusedOn: null,
    followUpReason: null,
    followUpDate: null,
    followUpTime: null,
    followUpDoneOn: null,
    archivedAt: null,
    createdAt: new Date(2026, 10, sequence),
    ...overrides
  }
}

function fixedClock(instant: DateTime.Zoned) {
  return Layer.effectDiscard(
    TestClock.setTime(DateTime.toEpochMillis(instant))
  ).pipe(
    Layer.provideMerge(TestClock.layer()),
    Layer.merge(DateTime.layerCurrentZone(instant.zone))
  )
}

export function testRuntime(
  {
    people = [],
    history = [],
    signatures = []
  }: {
    people?: Person[]
    history?: HistoryEntry[]
    signatures?: Signature[]
  } = {},
  instant: DateTime.Zoned = now
) {
  const runtime = ManagedRuntime.make(
    Layer.mergeAll(
      personRepositoryFake(people).pipe(
        Layer.provideMerge(
          Layer.mergeAll(
            historyEntryRepositoryFake(history),
            signatureRepositoryFake(signatures)
          )
        )
      ),
      fixedClock(instant)
    )
  )
  return <A, E>(
    effect: Effect.Effect<
      A,
      E,
      ManagedRuntime.ManagedRuntime.Services<typeof runtime>
    >
  ) => runtime.runPromise(effect)
}
