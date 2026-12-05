import { ConfigProvider, Effect, Layer } from "effect"
import { describe, expect, it } from "vite-plus/test"

import { AuthRepository } from "@/data/auth.repository"
import {
  authRepositoryFake,
  makeAuthRepositoryFake
} from "@/data/auth.repository.fake"
import {
  AuthConfig,
  authLayer,
  authState,
  handleAuthRequest,
  requireSession,
  syncAccount
} from "@/services/auth.service"

const enabled = {
  AUTH_ENABLED: "true",
  AUTH_EMAIL: "moi@exemple.fr",
  AUTH_PASSWORD: "Mot-de-passe-1"
}

const pipelineFn = {
  name: "getPipeline",
  filename: "src/services/person.functions.ts"
}

const authStateFn = {
  name: "getAuthState",
  filename: "src/services/auth.functions.ts"
}

type Seed = Parameters<typeof makeAuthRepositoryFake>[0]

function setup(env: Record<string, string>, seed: Seed = []) {
  const repository = makeAuthRepositoryFake(seed)
  const provide = <A, E>(
    effect: Effect.Effect<A, E, AuthRepository | AuthConfig>
  ) =>
    effect.pipe(
      Effect.provideService(AuthRepository, repository),
      Effect.provide(AuthConfig.layer),
      Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnvRecord(env)))
    )
  const run = <A, E>(
    effect: Effect.Effect<A, E, AuthRepository | AuthConfig>
  ) => Effect.runPromise(provide(effect))
  const fail = <A, E>(
    effect: Effect.Effect<A, E, AuthRepository | AuthConfig>
  ) => Effect.runPromise(Effect.flip(provide(effect)))
  const signIn = async (email: string, password: string) => {
    const response = await run(
      handleAuthRequest(
        new Request("http://localhost/api/auth/sign-in/email", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, password })
        })
      )
    )
    return new Headers({
      cookie: response.headers
        .getSetCookie()
        .map((cookie) => cookie.split(";")[0])
        .join("; ")
    })
  }
  const accounts = () => Effect.runPromise(repository.accounts())
  return { repository, run, fail, signIn, accounts }
}

describe("AuthService · accès", () => {
  it.each(["development", "test"])(
    "en %s, désactivée par défaut : ni les pages ni les server functions n'exigent de connexion",
    async (environment) => {
      const { run } = setup({ NODE_ENV: environment })

      expect(await run(authState(new Headers()))).toEqual({
        required: false,
        signedIn: false
      })
      await expect(
        run(requireSession(new Headers(), pipelineFn))
      ).resolves.toBeUndefined()
    }
  )

  it("sans NODE_ENV ni AUTH_ENABLED : la configuration est refusée", async () => {
    const { fail, accounts } = setup({})

    const error = await fail(syncAccount)

    expect(error._tag).toBe("ConfigError")
    expect(error.message).toContain("AUTH_ENABLED")
    expect(await accounts()).toEqual([])
  })

  it("en production sans AUTH_ENABLED : la configuration est refusée", async () => {
    const { fail, accounts } = setup({
      NODE_ENV: "production"
    })

    const error = await fail(syncAccount)

    expect(error._tag).toBe("ConfigError")
    expect(error.message).toContain("AUTH_ENABLED")
    expect(await accounts()).toEqual([])
  })

  it("en production avec AUTH_ENABLED=false : désactivée explicitement", async () => {
    const { run } = setup({
      NODE_ENV: "production",
      AUTH_ENABLED: "false"
    })

    await run(syncAccount)

    expect(await run(authState(new Headers()))).toEqual({
      required: false,
      signedIn: false
    })
  })

  it("activée : une page sans session renvoie à la connexion", async () => {
    const { run } = setup(enabled)

    expect(await run(authState(new Headers()))).toEqual({
      required: true,
      signedIn: false
    })
  })

  it("activée : une server function sans session est refusée", async () => {
    const { fail } = setup(enabled)

    const error = await fail(requireSession(new Headers(), pipelineFn))

    expect(error._tag).toBe("SignInRequired")
    expect(error.message).toBe("Connexion requise")
  })

  it("activée : seule la lecture de l'état de connexion reste ouverte sans session", async () => {
    const { run, fail } = setup(enabled)

    await expect(
      run(requireSession(new Headers(), authStateFn))
    ).resolves.toBeUndefined()
    const homonym = { ...authStateFn, filename: pipelineFn.filename }
    expect((await fail(requireSession(new Headers(), homonym)))._tag).toBe(
      "SignInRequired"
    )
  })

  it("activée avec une session : pages et server functions sont accessibles", async () => {
    const { run, signIn } = setup(enabled)
    await run(syncAccount)

    const headers = await signIn("moi@exemple.fr", "Mot-de-passe-1")

    expect(await run(authState(headers))).toEqual({
      required: true,
      signedIn: true
    })
    await expect(
      run(requireSession(headers, pipelineFn))
    ).resolves.toBeUndefined()
  })

  it("désactivée : l'API de connexion n'existe pas", async () => {
    const { run } = setup({ NODE_ENV: "development" }, [
      { id: "a", email: "moi@exemple.fr", password: "Mot-de-passe-1" }
    ])

    const response = await run(
      handleAuthRequest(
        new Request("http://localhost/api/auth/sign-in/email", {
          method: "POST",
          body: JSON.stringify({
            email: "moi@exemple.fr",
            password: "Mot-de-passe-1"
          })
        })
      )
    )

    expect(response.status).toBe(404)
  })
})

describe("AuthService · compte unique de la configuration", () => {
  it("crée le compte configuré s'il manque", async () => {
    const { run, repository, accounts } = setup(enabled)

    await run(syncAccount)

    const [account, ...others] = await accounts()
    expect(account?.email).toBe("moi@exemple.fr")
    expect(others).toEqual([])
    expect(
      await run(repository.passwordMatches(account?.id ?? "", "Mot-de-passe-1"))
    ).toBe(true)
  })

  it("remet le mot de passe de la configuration s'il a changé", async () => {
    const { run, repository, accounts } = setup(enabled, [
      { id: "a", email: "moi@exemple.fr", password: "ancien" }
    ])

    await run(syncAccount)

    expect(await accounts()).toEqual([{ id: "a", email: "moi@exemple.fr" }])
    expect(await run(repository.passwordMatches("a", "Mot-de-passe-1"))).toBe(
      true
    )
  })

  it("garde le compte à jour tel quel, avec ses sessions", async () => {
    const { run, repository, signIn } = setup(enabled, [
      { id: "a", email: "moi@exemple.fr", password: "Mot-de-passe-1" }
    ])
    const headers = await signIn("moi@exemple.fr", "Mot-de-passe-1")

    await run(syncAccount)

    expect(await run(repository.sessionOf(headers))).toEqual({
      accountId: "a"
    })
  })

  it("supprime tout autre compte que celui de la configuration", async () => {
    const { run, accounts } = setup(enabled, [
      { id: "old", email: "ancien@exemple.fr", password: "Mot-de-passe-1" }
    ])

    await run(syncAccount)

    expect((await accounts()).map((account) => account.email)).toEqual([
      "moi@exemple.fr"
    ])
  })

  it("désactivée : ne touche pas aux comptes", async () => {
    const { run, accounts } = setup({ NODE_ENV: "development" }, [
      { id: "old", email: "ancien@exemple.fr", password: "x" }
    ])

    await run(syncAccount)

    expect(await accounts()).toEqual([
      { id: "old", email: "ancien@exemple.fr" }
    ])
  })

  it.each([
    ["trop court", "Mdp-1"],
    ["sans minuscule", "MOT-DE-PASSE-1"],
    ["sans majuscule", "mot-de-passe-1"],
    ["sans chiffre", "Mot-de-passe"],
    ["sans caractère spécial", "Motdepasse1"]
  ])(
    "activée avec un mot de passe %s : la configuration est refusée",
    async (_case, password) => {
      const { fail, accounts } = setup({
        ...enabled,
        AUTH_PASSWORD: password
      })

      const error = await fail(syncAccount)

      expect(error._tag).toBe("ConfigError")
      expect(error.message).toContain(
        "AUTH_PASSWORD doit faire au moins 8 caractères"
      )
      expect(await accounts()).toEqual([])
    }
  )

  it.each(["AUTH_EMAIL", "AUTH_PASSWORD"])(
    "activée sans %s : la configuration est refusée",
    async (missing) => {
      const { fail, accounts } = setup(
        Object.fromEntries(
          Object.entries(enabled).filter(([name]) => name !== missing)
        )
      )

      const error = await fail(syncAccount)

      expect(error._tag).toBe("ConfigError")
      expect(await accounts()).toEqual([])
    }
  )
})

describe("AuthService · couche d'authentification", () => {
  async function requestedRepository(env: Record<string, string>) {
    const requested: boolean[] = []
    await Effect.runPromise(
      Layer.build(
        authLayer((betterAuthRequired) => {
          requested.push(betterAuthRequired)
          return authRepositoryFake()
        })
      ).pipe(
        Effect.scoped,
        Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnvRecord(env)))
      )
    )
    return requested
  }

  it("activée : le repository est construit avec Better Auth requis", async () => {
    expect(await requestedRepository(enabled)).toEqual([true])
  })

  it("désactivée : le repository est construit sans exiger Better Auth", async () => {
    expect(await requestedRepository({ NODE_ENV: "development" })).toEqual([
      false
    ])
  })
})
