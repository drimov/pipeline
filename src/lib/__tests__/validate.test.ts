import { describe, expect, it } from "vite-plus/test"

import { validate } from "@/lib/validate"
import { signInInputValidator } from "@/services/session.validator"

describe("validate", () => {
  it("renvoie la valeur décodée", async () => {
    expect(
      await validate(signInInputValidator, {
        email: " moi@site.fr ",
        password: "x"
      })
    ).toEqual({ ok: true, value: { email: "moi@site.fr", password: "x" } })
  })

  it("renvoie la première erreur de chaque champ", async () => {
    expect(
      await validate(signInInputValidator, { email: "", password: "" })
    ).toEqual({
      ok: false,
      errors: { email: "Champ obligatoire", password: "Champ obligatoire" }
    })
  })

  it("range une erreur sans chemin sous « form »", async () => {
    const validator = {
      "~standard": {
        validate: () => ({
          issues: [
            { message: "Erreur" },
            { message: "Autre", path: [{ key: "a" }] }
          ]
        })
      }
    }

    expect(await validate(validator, {})).toEqual({
      ok: false,
      errors: { form: "Erreur", a: "Autre" }
    })
  })
})
