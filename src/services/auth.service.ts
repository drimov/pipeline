import { Config, Context, Data, Effect, Layer, Option, Redacted } from "effect"

import { AuthRepository } from "@/data/auth.repository"
import { AuthPassword } from "@/services/auth.validator"

export class SignInRequired extends Data.TaggedError("SignInRequired") {
  override readonly message = "Connexion requise"
}

export type AuthState = { required: boolean; signedIn: boolean }

export type ServerFnIdentity = { name: string; filename: string }

export class AuthConfig extends Context.Service<
  AuthConfig,
  | { readonly enabled: false }
  | {
      readonly enabled: true
      readonly email: string
      readonly password: Redacted.Redacted
    }
>()("AuthConfig") {
  static readonly layer = Layer.effect(
    this,
    Effect.gen(function* () {
      const environment = yield* Config.option(Config.String("NODE_ENV"))
      // Fails closed: outside an explicit development or test environment, AUTH_ENABLED is required rather than defaulting to an open app.
      const local = Option.exists(
        environment,
        (name) => name === "development" || name === "test"
      )
      const enabled = yield* local
        ? Config.Boolean("AUTH_ENABLED").pipe(Config.withDefault(false))
        : Config.Boolean("AUTH_ENABLED")
      if (!enabled) return { enabled: false } as const
      return {
        enabled: true,
        email: yield* Config.NonEmptyString("AUTH_EMAIL"),
        password: yield* Config.schema(AuthPassword, "AUTH_PASSWORD").pipe(
          Config.map(Redacted.make)
        )
      } as const
    })
  )
}

export const authLayer = <E, R>(
  repositoryLayer: (
    betterAuthRequired: boolean
  ) => Layer.Layer<AuthRepository, E, R>
) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const { enabled } = yield* AuthConfig
      return repositoryLayer(enabled)
    })
  ).pipe(Layer.provideMerge(AuthConfig.layer))

type AuthEffect<A, E = never> = Effect.Effect<A, E, AuthRepository | AuthConfig>

// Reading the sign-in state is what lets a page send the visitor to sign in.
const openServerFns: readonly ServerFnIdentity[] = [
  { name: "getAuthState", filename: "src/services/auth.functions.ts" }
]

const isOpen = (serverFn: ServerFnIdentity) =>
  openServerFns.some(
    (open) =>
      open.name === serverFn.name && serverFn.filename.endsWith(open.filename)
  )

export const syncAccount: AuthEffect<void> = Effect.gen(function* () {
  const config = yield* AuthConfig
  if (!config.enabled) return
  const { email, password } = config
  const repository = yield* AuthRepository
  const accounts = yield* repository.accounts()
  for (const other of accounts.filter((account) => account.email !== email))
    yield* repository.removeAccount(other.id)
  const current = accounts.find((account) => account.email === email)
  if (!current) {
    yield* repository.createAccount(email, Redacted.value(password))
    return
  }
  if (
    !(yield* repository.passwordMatches(current.id, Redacted.value(password)))
  )
    yield* repository.setPassword(current.id, Redacted.value(password))
})

export const authState = (headers: Headers): AuthEffect<AuthState> =>
  Effect.gen(function* () {
    if (!(yield* AuthConfig).enabled)
      return { required: false, signedIn: false }
    const repository = yield* AuthRepository
    const current = yield* repository.sessionOf(headers)
    return { required: true, signedIn: current !== undefined }
  })

export const requireSession = (
  headers: Headers,
  serverFn: ServerFnIdentity
): AuthEffect<void, SignInRequired> =>
  Effect.gen(function* () {
    if (isOpen(serverFn)) return
    const { required, signedIn } = yield* authState(headers)
    if (required && !signedIn) return yield* new SignInRequired()
  })

export const handleAuthRequest = (request: Request): AuthEffect<Response> =>
  Effect.gen(function* () {
    if (!(yield* AuthConfig).enabled)
      return new Response("Not Found", { status: 404 })
    const repository = yield* AuthRepository
    return yield* repository.handle(request)
  })
