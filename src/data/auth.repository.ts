import { Config, Context, Effect, Layer, Option, Redacted } from "effect"

import { databaseLayer, SqliteDatabase, type Database } from "@/data/db"
import { account, session, user, verification } from "@/data/schema"

export type Account = { id: string; email: string }

export type AuthSession = { accountId: string }

export class AuthRepository extends Context.Service<
  AuthRepository,
  {
    accounts(): Effect.Effect<Account[]>
    createAccount(email: string, password: string): Effect.Effect<Account>
    passwordMatches(id: string, password: string): Effect.Effect<boolean>
    setPassword(id: string, password: string): Effect.Effect<void>
    removeAccount(id: string): Effect.Effect<void>
    sessionOf(headers: Headers): Effect.Effect<AuthSession | undefined>
    handle(request: Request): Effect.Effect<Response>
  }
>()("AuthRepository") {}

export class BetterAuthConfig extends Context.Service<
  BetterAuthConfig,
  {
    readonly secret: Option.Option<Redacted.Redacted>
    readonly baseURL: Option.Option<string>
    readonly trustedProxies: Option.Option<ReadonlyArray<string>>
  }
>()("BetterAuthConfig") {
  // Not required with authentication off: Better Auth is then never loaded.
  static readonly layer = (required: boolean) =>
    Layer.effect(
      this,
      Effect.gen(function* () {
        const secret = Config.Redacted("BETTER_AUTH_SECRET")
        return {
          secret: yield* required
            ? secret.pipe(Config.map(Option.some))
            : Config.option(secret),
          baseURL: yield* Config.option(Config.String("BETTER_AUTH_URL")),
          trustedProxies: yield* Config.option(
            Config.String("BETTER_AUTH_TRUSTED_PROXIES").pipe(
              Config.map((value) =>
                value.split(",").map((proxy) => proxy.trim())
              )
            )
          )
        }
      })
    )
}

// Imported on first use: with authentication off, the server never loads Better Auth.
async function createAuth(db: Database, config: BetterAuthConfig["Service"]) {
  if (Option.isNone(config.secret))
    throw new Error("BETTER_AUTH_SECRET manquant")
  const [{ betterAuth }, { drizzleAdapter }, { tanstackStartCookies }] =
    await Promise.all([
      import("better-auth"),
      import("better-auth/adapters/drizzle"),
      import("better-auth/tanstack-start")
    ])
  return betterAuth({
    secret: Redacted.value(config.secret.value),
    baseURL: Option.getOrUndefined(config.baseURL),
    database: drizzleAdapter(db, {
      provider: "sqlite",
      schema: { user, session, account, verification }
    }),
    emailAndPassword: { enabled: true, disableSignUp: true },
    rateLimit: { enabled: true },
    // Without trusted proxies, the sign-in limit was keyed on an X-Forwarded-For the client chose (security audit, December 2026).
    advanced: {
      ipAddress: {
        trustedProxies: Option.match(config.trustedProxies, {
          onNone: () => undefined,
          onSome: (proxies) => [...proxies]
        })
      }
    },
    // The account is managed only through AUTH_EMAIL and AUTH_PASSWORD (INTENT.md).
    disabledPaths: [
      "/change-password",
      "/change-email",
      "/update-user",
      "/delete-user",
      "/revoke-session",
      "/revoke-sessions",
      "/revoke-other-sessions"
    ],
    plugins: [tanstackStartCookies()]
  })
}

const credential = "credential"

// node:sqlite runs Drizzle transactions synchronously: Better Auth's asynchronous
// writes (user then credential account) cannot share one, as in its own sign-up.
export function makeAuthRepository(
  db: Database,
  config: BetterAuthConfig["Service"]
): AuthRepository["Service"] {
  let auth: ReturnType<typeof createAuth> | undefined
  const getAuth = () => (auth ??= createAuth(db, config))
  const context = async () => (await getAuth()).$context

  async function passwordHash(id: string) {
    const accounts = await (await context()).internalAdapter.findAccounts(id)
    return accounts.find((candidate) => candidate.providerId === credential)
      ?.password
  }

  return {
    accounts: () =>
      Effect.promise(async () => {
        const users = await (await context()).internalAdapter.listUsers()
        return users.map(({ id, email }) => ({ id, email }))
      }),
    createAccount: (email, password) =>
      Effect.promise(async () => {
        const ctx = await context()
        const created = await ctx.internalAdapter.createUser(
          { email, name: email },
          { method: "email-password" }
        )
        await ctx.internalAdapter.linkAccount({
          userId: created.id,
          providerId: credential,
          accountId: created.id,
          password: await ctx.password.hash(password)
        })
        return { id: created.id, email: created.email }
      }),
    passwordMatches: (id, password) =>
      Effect.promise(async () => {
        const hash = await passwordHash(id)
        if (!hash) return false
        return (await context()).password.verify({ password, hash })
      }),
    setPassword: (id, password) =>
      Effect.promise(async () => {
        const ctx = await context()
        await ctx.internalAdapter.updatePassword(
          id,
          await ctx.password.hash(password)
        )
        await ctx.internalAdapter.deleteUserSessions(id)
      }),
    removeAccount: (id) =>
      Effect.promise(async () =>
        (await context()).internalAdapter.deleteUser(id)
      ),
    sessionOf: (headers) =>
      Effect.promise(async () => {
        const current = await (await getAuth()).api.getSession({ headers })
        return current ? { accountId: current.user.id } : undefined
      }),
    handle: (request) =>
      Effect.promise(async () => (await getAuth()).handler(request))
  }
}

export const authRepositoryLayer = (betterAuthRequired: boolean) =>
  Layer.effect(
    AuthRepository,
    Effect.gen(function* () {
      return makeAuthRepository(yield* SqliteDatabase, yield* BetterAuthConfig)
    })
  ).pipe(
    Layer.provide([databaseLayer, BetterAuthConfig.layer(betterAuthRequired)])
  )
