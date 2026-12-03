import { describe, expect, it } from "vite-plus/test";

import { fieldErrorsFrom } from "@/lib/field-errors";

function validationError(issues: unknown) {
  return new Error(JSON.stringify(issues, undefined, 2));
}

describe("fieldErrorsFrom", () => {
  it("associe chaque champ à son message", () => {
    const error = validationError([
      { path: ["email"], message: "Champ obligatoire" },
      { path: ["phone"], message: "Champ obligatoire" },
    ]);

    expect(fieldErrorsFrom(error)).toEqual({
      email: "Champ obligatoire",
      phone: "Champ obligatoire",
    });
  });

  it("garde le premier message d'un champ", () => {
    const error = validationError([
      { path: ["email"], message: "Premier" },
      { path: ["email"], message: "Second" },
    ]);

    expect(fieldErrorsFrom(error)).toEqual({ email: "Premier" });
  });

  it.each([
    ["une erreur sans JSON", new Error("Réseau indisponible")],
    ["un JSON qui n'est pas une liste", validationError({ path: ["email"] })],
    ["une liste sans champ", validationError([{ message: "Sans chemin" }])],
    ["une valeur qui n'est pas une erreur", "boom"],
  ])("renvoie undefined pour %s", (_, error) => {
    expect(fieldErrorsFrom(error)).toBeUndefined();
  });
});
