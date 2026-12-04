import { DateTime, Effect, Layer, ManagedRuntime } from "effect"

import { historyEntryRepositoryLayer } from "@/data/history-entry.repository"
import { personRepositoryLayer } from "@/data/person.repository"
import { signatureRepositoryLayer } from "@/data/signature.repository"

// "Today" is the user's local day: the server runs in the user's time zone.
const appLayer = Layer.mergeAll(
  personRepositoryLayer,
  historyEntryRepositoryLayer,
  signatureRepositoryLayer
).pipe(Layer.provideMerge(DateTime.layerCurrentZoneLocal))

const runtime = ManagedRuntime.make(appLayer)

export function run<A, E extends { readonly message: string }>(
  effect: Effect.Effect<A, E, Layer.Success<typeof appLayer>>
): Promise<A> {
  return runtime.runPromise(
    effect.pipe(Effect.mapError((error) => new Error(error.message)))
  )
}
