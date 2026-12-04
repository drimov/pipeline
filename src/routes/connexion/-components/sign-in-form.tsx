import { useForm, useSelector } from "@tanstack/react-form"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  decodeSignInInput,
  signInInputValidator,
  type SignInInput
} from "@/services/session.validator"

const missingFields = "Email et mot de passe obligatoires."

type SignInFormProps = {
  signIn: (input: { data: SignInInput }) => Promise<unknown>
  onSignedIn: () => void
}

export function SignInForm({ signIn, onSignedIn }: SignInFormProps) {
  const [serverError, setServerError] = useState("")
  const form = useForm({
    defaultValues: { email: "", password: "" },
    validators: { onSubmit: signInInputValidator },
    onSubmit: async ({ value }) => {
      setServerError("")
      try {
        await signIn({ data: decodeSignInInput(value) })
        onSignedIn()
      } catch (cause) {
        setServerError(cause instanceof Error ? cause.message : missingFields)
      }
    }
  })
  const invalid = useSelector(form.store, (state) => !state.isValid)
  const pending = useSelector(form.store, (state) => state.isSubmitting)
  const error = invalid ? missingFields : serverError

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
      aria-labelledby="sign-in-title"
      className="flex w-full max-w-sm flex-col gap-5 border border-foreground bg-card p-6 sm:p-8"
    >
      <span className="font-serif text-4xl leading-none italic">Pipeline</span>
      <h1 id="sign-in-title" className="m-0 text-3xl">
        Connexion
      </h1>
      <form.Field name="email">
        {(field) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor="sign-in-email">Email</Label>
            <Input
              id="sign-in-email"
              type="email"
              autoComplete="username"
              value={field.state.value}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
              aria-invalid={field.state.meta.errors.length > 0}
            />
          </div>
        )}
      </form.Field>
      <form.Field name="password">
        {(field) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor="sign-in-password">Mot de passe</Label>
            <Input
              id="sign-in-password"
              type="password"
              autoComplete="current-password"
              value={field.state.value}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
              aria-invalid={field.state.meta.errors.length > 0}
            />
          </div>
        )}
      </form.Field>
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
