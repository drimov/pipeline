import { createFileRoute, useNavigate } from "@tanstack/react-router"

import { SignInForm } from "@/routes/connexion/-components/sign-in-form"
import { signIn } from "@/services/session.functions"

export const Route = createFileRoute("/connexion/")({
  component: SignInPage
})

function SignInPage() {
  const navigate = useNavigate()

  return (
    <main className="grid min-h-dvh place-items-center bg-background p-4 sm:p-6">
      <SignInForm
        signIn={signIn}
        onSignedIn={() => void navigate({ to: "/" })}
      />
    </main>
  )
}
