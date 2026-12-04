import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { SignInForm } from "@/routes/connexion/-components/sign-in-form"

const signIn = vi.fn()

beforeEach(() => {
  signIn.mockReset()
})

describe("écran Connexion", () => {
  it("affiche le formulaire de connexion", () => {
    render(<SignInForm signIn={signIn} onSignedIn={vi.fn()} />)

    expect(screen.getByRole("heading", { name: "Connexion" })).toBeTruthy()
    expect(screen.getByLabelText("Email").getAttribute("autocomplete")).toBe(
      "username"
    )
    expect(
      screen.getByLabelText("Mot de passe").getAttribute("autocomplete")
    ).toBe("current-password")
    expect(
      screen.getByText(
        "Un seul compte, défini dans la configuration du serveur. Pas d’inscription."
      )
    ).toBeTruthy()
  })

  it("refuse l’envoi si un champ est vide, sans appeler le serveur", async () => {
    render(<SignInForm signIn={signIn} onSignedIn={vi.fn()} />)

    await userEvent.type(screen.getByLabelText("Email"), "moi@exemple.fr")
    await userEvent.click(screen.getByRole("button", { name: "Se connecter" }))

    expect(screen.getByRole("alert").textContent).toBe(
      "Email et mot de passe obligatoires."
    )
    expect(signIn).not.toHaveBeenCalled()
  })

  it("se connecte puis prévient l’écran", async () => {
    signIn.mockResolvedValue({ signedIn: true })
    const onSignedIn = vi.fn()
    render(<SignInForm signIn={signIn} onSignedIn={onSignedIn} />)

    await userEvent.type(screen.getByLabelText("Email"), " moi@exemple.fr ")
    await userEvent.type(screen.getByLabelText("Mot de passe"), "secret")
    await userEvent.click(screen.getByRole("button", { name: "Se connecter" }))

    expect(signIn).toHaveBeenCalledWith({
      data: { email: "moi@exemple.fr", password: "secret" }
    })
    expect(onSignedIn).toHaveBeenCalled()
  })

  it("affiche l’erreur du serveur", async () => {
    signIn.mockRejectedValue(new Error("Identifiants incorrects."))
    const onSignedIn = vi.fn()
    render(<SignInForm signIn={signIn} onSignedIn={onSignedIn} />)

    await userEvent.type(screen.getByLabelText("Email"), "moi@exemple.fr")
    await userEvent.type(screen.getByLabelText("Mot de passe"), "faux")
    await userEvent.click(screen.getByRole("button", { name: "Se connecter" }))

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Identifiants incorrects."
    )
    expect(onSignedIn).not.toHaveBeenCalled()
  })
})
