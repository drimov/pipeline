import { Effect, Layer } from "effect"

import { AuthRepository, type Account } from "@/data/auth.repository"

const sessionCookie = "fake.session_token"

type StoredAccount = Account & { password: string }

function sessionToken(headers: Headers) {
  const cookies = headers.get("cookie") ?? ""
  return cookies
    .split(";")
    .map((cookie) => cookie.trim().split("="))
    .find(([name]) => name === sessionCookie)?.[1]
}

export function authRepositoryFake(seed: readonly StoredAccount[] = []) {
  return Layer.sync(AuthRepository, () => makeAuthRepositoryFake(seed))
}

export function makeAuthRepositoryFake(
  seed: readonly StoredAccount[] = []
): AuthRepository["Service"] {
  const accounts = new Map(seed.map((account) => [account.id, { ...account }]))
  const sessions = new Map<string, string>()

  async function signIn(request: Request) {
    const { email, password } = (await request.json()) as {
      email: string
      password: string
    }
    const account = [...accounts.values()].find(
      (candidate) => candidate.email === email
    )
    if (!account || account.password !== password)
      return Response.json(
        { code: "INVALID_EMAIL_OR_PASSWORD" },
        { status: 401 }
      )
    const token = crypto.randomUUID()
    sessions.set(token, account.id)
    return Response.json(
      { user: { id: account.id, email: account.email } },
      { headers: { "set-cookie": `${sessionCookie}=${token}; Path=/` } }
    )
  }

  function signOut(request: Request) {
    const token = sessionToken(request.headers)
    if (token) sessions.delete(token)
    return Response.json(
      { success: true },
      { headers: { "set-cookie": `${sessionCookie}=; Path=/; Max-Age=0` } }
    )
  }

  return {
    accounts: () =>
      Effect.sync(() =>
        [...accounts.values()].map(({ id, email }) => ({ id, email }))
      ),
    createAccount: (email, password) =>
      Effect.sync(() => {
        const id = crypto.randomUUID()
        accounts.set(id, { id, email, password })
        return { id, email }
      }),
    passwordMatches: (id, password) =>
      Effect.sync(() => accounts.get(id)?.password === password),
    setPassword: (id, password) =>
      Effect.sync(() => {
        const account = accounts.get(id)
        if (account) account.password = password
        for (const [token, accountId] of sessions)
          if (accountId === id) sessions.delete(token)
      }),
    removeAccount: (id) =>
      Effect.sync(() => {
        accounts.delete(id)
        for (const [token, accountId] of sessions)
          if (accountId === id) sessions.delete(token)
      }),
    sessionOf: (headers) =>
      Effect.sync(() => {
        const accountId = sessions.get(sessionToken(headers) ?? "")
        return accountId === undefined ? undefined : { accountId }
      }),
    handle: (request) =>
      Effect.promise(async () => {
        const path = new URL(request.url).pathname
        if (request.method === "POST" && path.endsWith("/sign-in/email"))
          return signIn(request)
        if (request.method === "POST" && path.endsWith("/sign-out"))
          return signOut(request)
        return new Response("Not Found", { status: 404 })
      })
  }
}
