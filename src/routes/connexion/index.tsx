import { createFileRoute, useRouter } from "@tanstack/react-router"

import { signInWithEmail } from "@/lib/auth-client"
import { SignInForm } from "@/routes/connexion/-components/sign-in-form"

export const Route = createFileRoute("/connexion/")({
  component: SignInPage
})

function SignInPage() {
  const router = useRouter()

  return (
    <main className="grid min-h-dvh place-items-center bg-background p-4 sm:p-6">
      <SignInForm
        signIn={({ data }) => signInWithEmail(data)}
        onSignedIn={() =>
          void router.invalidate().then(() => router.navigate({ to: "/" }))
        }
      />
    </main>
  )
}
