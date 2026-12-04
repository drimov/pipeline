import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { validate } from "@/lib/validate"
import {
  signInInputValidator,
  type SignInInput
} from "@/services/session.validator"

const missingFields = "Email et mot de passe obligatoires."

type SignInFormProps = {
  signIn: (input: { data: SignInInput }) => Promise<unknown>
  onSignedIn: () => void
}

export function SignInForm({ signIn, onSignedIn }: SignInFormProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = await validate(signInInputValidator, { email, password })
    if (!result.ok) {
      setError(missingFields)
      return
    }
    setError("")
    setPending(true)
    try {
      await signIn({ data: result.value })
      onSignedIn()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : missingFields)
    } finally {
      setPending(false)
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void submit(event)}
      aria-labelledby="sign-in-title"
      className="flex w-full max-w-sm flex-col gap-5 border border-foreground bg-card p-6 sm:p-8"
    >
      <span className="font-serif text-4xl leading-none italic">Pipeline</span>
      <h1 id="sign-in-title" className="m-0 text-3xl">
        Connexion
      </h1>
      <div className="flex flex-col gap-2">
        <Label htmlFor="sign-in-email">Email</Label>
        <Input
          id="sign-in-email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={error === missingFields && !email.trim()}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="sign-in-password">Mot de passe</Label>
        <Input
          id="sign-in-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={error === missingFields && !password}
        />
      </div>
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        Se connecter
      </Button>
      <p className="m-0 text-xs text-muted-foreground">
        Un seul compte, défini dans la configuration du serveur. Pas
        d’inscription.
      </p>
    </form>
  )
}
