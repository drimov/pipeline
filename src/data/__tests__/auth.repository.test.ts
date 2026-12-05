import {
  ConfigProvider,
  Context,
  Effect,
  Layer,
  Option,
  Redacted
} from "effect"
import { describe, expect, it } from "vite-plus/test"

import {
  authRepositoryLayer,
  BetterAuthConfig,
  makeAuthRepository,
  type AuthRepository
} from "@/data/auth.repository"
import { makeAuthRepositoryFake } from "@/data/auth.repository.fake"
import { openDatabase } from "@/data/db"

const run = <A>(effect: Effect.Effect<A>) => Effect.runPromise(effect)

const origin = "http://localhost:3000"

const betterAuthConfig = {
  secret: Option.some(Redacted.make("secret-de-test-pour-le-contrat-d-auth")),
  baseURL: Option.some(origin),
  trustedProxies: Option.none()
}

const proxy = "10.0.0.2"

let client = 0

function postAuth(
  repository: AuthRepository["Service"],
  path: string,
  body: unknown,
  cookie = ""
) {
  client += 1
  return run(
    repository.handle(
      new Request(`${origin}/api/auth${path}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin,
          cookie,
          // Each call gets its own client address: Better Auth limits sign-in attempts per address.
          "x-forwarded-for": `10.0.0.${client}`
        },
        body: JSON.stringify(body)
      })
    )
  )
}

const cookieOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ")

const withCookie = (cookie: string) => new Headers({ cookie })

describe.each([
  ["fake", () => makeAuthRepositoryFake()],
  [
    "Better Auth + Drizzle",
    async () =>
      makeAuthRepository(await openDatabase(":memory:"), betterAuthConfig)
  ]
])("AuthRepository (%s)", (_, createRepository) => {
  async function setup() {
    const repository = await createRepository()
    const account = await run(
      repository.createAccount("moi@exemple.fr", "mot-de-passe-1")
    )
    const signIn = (email: string, password: string) =>
      postAuth(repository, "/sign-in/email", { email, password })
    return { repository, account, signIn }
  }

  it("crée un compte puis le liste", async () => {
    const { repository, account } = await setup()

    expect(await run(repository.accounts())).toEqual([
      { id: account.id, email: "moi@exemple.fr" }
    ])
  })

  it("vérifie le mot de passe, puis le change", async () => {
    const { repository, account } = await setup()

    expect(
      await run(repository.passwordMatches(account.id, "mot-de-passe-1"))
    ).toBe(true)
    expect(await run(repository.passwordMatches(account.id, "autre"))).toBe(
      false
    )

    await run(repository.setPassword(account.id, "mot-de-passe-2"))

    expect(
      await run(repository.passwordMatches(account.id, "mot-de-passe-2"))
    ).toBe(true)
  })

  it("supprime un compte", async () => {
    const { repository, account } = await setup()

    await run(repository.removeAccount(account.id))

    expect(await run(repository.accounts())).toEqual([])
  })

  it("ouvre une session avec les bons identifiants, lue depuis son cookie", async () => {
    const { repository, account, signIn } = await setup()

    const response = await signIn("moi@exemple.fr", "mot-de-passe-1")

    expect(response.status).toBe(200)
    expect(
      await run(repository.sessionOf(withCookie(cookieOf(response))))
    ).toEqual({ accountId: account.id })
  })

  it("refuse de mauvais identifiants sans ouvrir de session", async () => {
    const { repository, signIn } = await setup()

    const response = await signIn("moi@exemple.fr", "faux")

    expect(response.status).toBe(401)
    expect(
      await run(repository.sessionOf(withCookie(cookieOf(response))))
    ).toBeUndefined()
    expect(await run(repository.sessionOf(new Headers()))).toBeUndefined()
  })

  it("la déconnexion ferme la session", async () => {
    const { repository, signIn } = await setup()
    const cookie = cookieOf(await signIn("moi@exemple.fr", "mot-de-passe-1"))

    const response = await postAuth(repository, "/sign-out", {}, cookie)

    expect(response.status).toBe(200)
    expect(await run(repository.sessionOf(withCookie(cookie)))).toBeUndefined()
  })

  it("changer le mot de passe ferme les sessions ouvertes", async () => {
    const { repository, account, signIn } = await setup()
    const cookie = cookieOf(await signIn("moi@exemple.fr", "mot-de-passe-1"))

    await run(repository.setPassword(account.id, "mot-de-passe-2"))

    expect(await run(repository.sessionOf(withCookie(cookie)))).toBeUndefined()
  })
})

describe("AuthRepository (Better Auth derrière un proxy)", () => {
  async function setup(trustedProxies: Option.Option<ReadonlyArray<string>>) {
    const repository = makeAuthRepository(await openDatabase(":memory:"), {
      ...betterAuthConfig,
      trustedProxies
    })
    await run(repository.createAccount("moi@exemple.fr", "mot-de-passe-1"))
    return (forwardedFor: string) =>
      run(
        repository.handle(
          new Request(`${origin}/api/auth/sign-in/email`, {
            method: "POST",
            headers: {
              "content-type": "application/json",
              origin,
              "x-forwarded-for": forwardedFor
            },
            body: JSON.stringify({ email: "moi@exemple.fr", password: "faux" })
          })
        )
      )
  }

  it("avec le proxy déclaré, un client bloqué ne bloque pas les autres", async () => {
    const signIn = await setup(Option.some([proxy]))

    for (let attempt = 0; attempt < 3; attempt++)
      await signIn(`198.51.100.9, ${proxy}`)

    expect((await signIn(`198.51.100.9, ${proxy}`)).status).toBe(429)
    expect((await signIn(`203.0.113.4, ${proxy}`)).status).toBe(401)
  })

  it("avec le proxy déclaré, changer l'adresse annoncée ne remet pas le compteur à zéro", async () => {
    const signIn = await setup(Option.some([proxy]))

    const statuses = []
    for (let attempt = 1; attempt <= 4; attempt++)
      statuses.push(
        (await signIn(`192.0.2.${attempt}, 198.51.100.10, ${proxy}`)).status
      )

    expect(statuses).toEqual([401, 401, 401, 429])
  })

  it("ferme les routes de gestion de compte inutiles", async () => {
    const repository = makeAuthRepository(
      await openDatabase(":memory:"),
      betterAuthConfig
    )

    const response = await postAuth(repository, "/change-password", {
      currentPassword: "mot-de-passe-1",
      newPassword: "mot-de-passe-2"
    })

    expect(response.status).toBe(404)
  })
})

describe("AuthRepository (Better Auth, configuration)", () => {
  const build = (required: boolean, env: Record<string, string>) =>
    Effect.runPromise(
      Effect.exit(
        Layer.build(authRepositoryLayer(required)).pipe(
          Effect.scoped,
          Effect.provide(
            ConfigProvider.layer(
              ConfigProvider.fromEnvRecord({
                TURSO_DATABASE_URL: ":memory:",
                ...env
              })
            )
          )
        )
      )
    )

  it("requise sans BETTER_AUTH_SECRET : la configuration est refusée", async () => {
    const exit = await build(true, {})

    expect(exit._tag).toBe("Failure")
    expect(String(exit)).toContain("BETTER_AUTH_SECRET")
  })

  it("requise avec BETTER_AUTH_SECRET : la couche se construit", async () => {
    const exit = await build(true, {
      BETTER_AUTH_SECRET: "secret-de-test-pour-le-contrat-d-auth"
    })

    expect(exit._tag).toBe("Success")
  })

  it("lit les proxys de confiance séparés par des virgules", async () => {
    const config = await Effect.runPromise(
      Layer.build(BetterAuthConfig.layer(true)).pipe(
        Effect.map((context) => Context.get(context, BetterAuthConfig)),
        Effect.scoped,
        Effect.provide(
          ConfigProvider.layer(
            ConfigProvider.fromEnvRecord({
              BETTER_AUTH_SECRET: "secret-de-test-pour-le-contrat-d-auth",
              BETTER_AUTH_TRUSTED_PROXIES: "10.0.0.2,10.0.0.3"
            })
          )
        )
      )
    )

    expect(config.trustedProxies).toEqual(Option.some(["10.0.0.2", "10.0.0.3"]))
  })

  it("non requise : la couche se construit sans BETTER_AUTH_SECRET", async () => {
    const exit = await build(false, {})

    expect(exit._tag).toBe("Success")
  })
})
