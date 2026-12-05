import { DateTime, Effect, Layer, ManagedRuntime } from "effect"

import { authRepositoryLayer } from "@/data/auth.repository"
import { historyEntryRepositoryLayer } from "@/data/history-entry.repository"
import { personRepositoryLayer } from "@/data/person.repository"
import { signatureRepositoryLayer } from "@/data/signature.repository"
import { AuthConfig, syncAccount } from "@/services/auth.service"

// "Today" is the user's local day: the server runs in the user's time zone.
const appLayer = Layer.mergeAll(
  personRepositoryLayer,
  historyEntryRepositoryLayer,
  signatureRepositoryLayer,
  authRepositoryLayer,
  AuthConfig.layer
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
    effect.pipe(Effect.mapError((error) => new Error(error.message)))
  )
}
