import { createAuthClient } from "better-auth/react"

const authClient = createAuthClient()

const tooManyRequests = 429

export async function signInWithEmail(input: {
  email: string
  password: string
}) {
  const { error } = await authClient.signIn.email(input)
  if (!error) return
  throw new Error(
    error.status === tooManyRequests
      ? "Trop de tentatives. Réessaie dans quelques secondes."
      : "Email ou mot de passe incorrect."
  )
}

export async function signOut() {
  await authClient.signOut()
}
