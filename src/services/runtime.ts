import { DateTime, Effect, Layer, ManagedRuntime } from "effect"

import { authRepositoryLayer } from "@/data/auth.repository"
import { historyEntryRepositoryLayer } from "@/data/history-entry.repository"
import { personRepositoryLayer } from "@/data/person.repository"
import { signatureRepositoryLayer } from "@/data/signature.repository"
import { authLayer, syncAccount } from "@/services/auth.service"

// "Today" is the user's local day: the server runs in the user's time zone.
const appLayer = Layer.mergeAll(
  personRepositoryLayer,
  historyEntryRepositoryLayer,
  signatureRepositoryLayer,
  authLayer(authRepositoryLayer)
).pipe(Layer.provideMerge(DateTime.layerCurrentZoneLocal))

// The configured account is put in place once, when the server starts using its layers.
const startupLayer = Layer.effectDiscard(syncAccount).pipe(
  Layer.provideMerge(appLayer)
)

const runtime = ManagedRuntime.make(startupLayer)

export function run<A, E extends { readonly message: string }>(
  effect: Effect.Effect<A, E, Layer.Success<typeof appLayer>>
): Promise<A> {
  return runtime.runPromise(
    effect.pipe(
      Effect.mapError((error) => new Error(error.message)),
      // Unexpected errors used to reach the browser with their raw message (SQL text, internal ids): the detail now stays in the server log (security audit, December 2026).
      Effect.catchDefect((defect) =>
        Effect.logError("Erreur inattendue", defect).pipe(
          Effect.andThen(
            Effect.fail(new Error("Une erreur inattendue est survenue."))
          )
        )
      )
    )
  )
}
