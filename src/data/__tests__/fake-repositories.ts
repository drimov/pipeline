import { Effect, Layer } from "effect"

import { HistoryEntryRepository } from "@/data/history-entry.repository"
import { historyEntryRepositoryFake } from "@/data/history-entry.repository.fake"
import { PersonRepository } from "@/data/person.repository"
import { personRepositoryFake } from "@/data/person.repository.fake"
import { SignatureRepository } from "@/data/signature.repository"
import { signatureRepositoryFake } from "@/data/signature.repository.fake"

export function fakeRepositories() {
  return Effect.runSync(
    Effect.gen(function* () {
      return {
        people: yield* PersonRepository,
        history: yield* HistoryEntryRepository,
        signatures: yield* SignatureRepository
      }
    }).pipe(
      Effect.provide(
        personRepositoryFake().pipe(
          Layer.provideMerge(
            Layer.mergeAll(
              historyEntryRepositoryFake(),
              signatureRepositoryFake()
            )
          )
        )
      )
    )
  )
}
