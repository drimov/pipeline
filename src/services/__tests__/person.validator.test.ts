import { describe, expect, it } from "vite-plus/test"

import {
  decodeNewPersonInput,
  dropProjectInputValidator,
  decodePersonDetailsInput,
  decodeSavePersonInput,
  newPersonInputValidator,
  peopleQueryValidator,
  personDetailsInputValidator,
  savePersonInputValidator
} from "@/services/person.validator"
import { signInInputValidator } from "@/services/session.validator"

type Validator = {
  "~standard": {
    validate: (input: unknown) => unknown
  }
}

function issues(validator: Validator, input: unknown) {
  const result = validator["~standard"].validate(input) as {
    issues?: Array<{ path: PropertyKey[]; message: string }>
  }
  return result.issues?.map(({ path, message }) => ({ path, message }))
}

const newPerson = {
  type: "prospect",
  firstName: " Léa ",
  lastName: "Roy",
  phone: "06 12 34 56 78",
  followUp: "none"
}

describe("NewPersonInput", () => {
  it("accepte un prospect avec un téléphone et retire les espaces", () => {
    expect(decodeNewPersonInput(newPerson)).toMatchObject({
      firstName: "Léa",
      phone: "06 12 34 56 78"
    })
  })

  it("accepte un email sans téléphone", () => {
    expect(
      issues(newPersonInputValidator, {
        ...newPerson,
        phone: "",
        email: "lea@roy.fr"
      })
    ).toBeUndefined()
  })

  it("exige au moins un téléphone ou un email", () => {
    expect(
      issues(newPersonInputValidator, { ...newPerson, phone: "", email: " " })
    ).toEqual([
      { path: ["phone"], message: "Indique au moins un téléphone ou un email." }
    ])
  })

  it.each(["firstName", "lastName"])("exige le champ %s", (field) => {
    expect(
      issues(newPersonInputValidator, { ...newPerson, [field]: " " })
    ).toEqual([{ path: [field], message: "Champ obligatoire" }])
  })

  it.each([
    ["email", "lea@roy", "Adresse email invalide"],
    ["phone", "06 12 ab", "Numéro de téléphone invalide"],
    ["phone", "123", "Numéro de téléphone invalide"],
    ["clientSince", "2024-5", "Mois invalide"],
    ["clientSince", "2024-13", "Mois invalide"],
    ["followUpDate", "2026-99-99", "Date invalide"],
    ["followUpDate", "2026-02-30", "Date invalide"]
  ])("rejette un %s mal formé", (field, value, message) => {
    expect(
      issues(newPersonInputValidator, { ...newPerson, [field]: value })
    ).toEqual([{ path: [field], message }])
  })

  it("exige une date quand la relance est à une date choisie", () => {
    expect(
      issues(newPersonInputValidator, { ...newPerson, followUp: "date" })
    ).toEqual([
      { path: ["followUpDate"], message: "Choisis une date pour la relance." }
    ])
    expect(
      issues(newPersonInputValidator, {
        ...newPerson,
        followUp: "date",
        followUpDate: "2026-12-20"
      })
    ).toBeUndefined()
  })

  it("refuse une source inconnue", () => {
    expect(
      issues(newPersonInputValidator, { ...newPerson, source: "fax" })
    ).toHaveLength(1)
  })
})

describe("PersonDetailsInput", () => {
  it("valide les coordonnées modifiées avec la même règle de contact", () => {
    expect(
      decodePersonDetailsInput({
        id: "p-1",
        firstName: "Léa",
        lastName: "Roy",
        email: "lea@roy.fr"
      })
    ).toMatchObject({ id: "p-1" })
    expect(
      issues(personDetailsInputValidator, {
        id: "p-1",
        firstName: "Léa",
        lastName: "Roy"
      })
    ).toEqual([
      { path: ["phone"], message: "Indique au moins un téléphone ou un email." }
    ])
  })
})

describe("SavePersonInput", () => {
  it("accepte une étape, un montant et une relance complète", () => {
    expect(
      decodeSavePersonInput({
        id: "p-1",
        stage: "none",
        amount: 4800,
        followUpReason: "Relancer",
        followUpDate: "2026-12-09",
        followUpTime: "14:30"
      })
    ).toMatchObject({ stage: "none", amount: 4800 })
    expect(
      issues(savePersonInputValidator, { id: "p-1", amount: null })
    ).toBeUndefined()
  })

  it("exige le motif et la date d'une relance", () => {
    expect(
      issues(savePersonInputValidator, {
        id: "p-1",
        followUpDate: "2026-12-09"
      })
    ).toEqual([{ path: ["followUpReason"], message: "Champ obligatoire" }])
    expect(
      issues(savePersonInputValidator, {
        id: "p-1",
        followUpReason: "Relancer"
      })
    ).toEqual([{ path: ["followUpDate"], message: "Champ obligatoire" }])
  })

  it.each([
    [{ amount: -5 }, "Montant positif"],
    [{ amount: 12.5 }, "Montant entier en euros"],
    [
      { followUpReason: "A", followUpDate: "2026-12-09", followUpTime: "9h" },
      "Heure invalide"
    ],
    [
      {
        followUpReason: "A",
        followUpDate: "2026-12-09",
        followUpTime: "25:00"
      },
      "Heure invalide"
    ]
  ])("rejette %o", (patch, message) => {
    expect(
      issues(savePersonInputValidator, { id: "p-1", ...patch })?.[0]?.message
    ).toBe(message)
  })
})

describe("SignInInput", () => {
  it("exige un email et un mot de passe", () => {
    expect(
      issues(signInInputValidator, { email: "", password: "" })?.map(
        ({ path }) => path
      )
    ).toEqual([["email"], ["password"]])
    expect(
      issues(signInInputValidator, { email: "moi@site.fr", password: "x" })
    ).toBeUndefined()
  })
})

describe("DropProjectInput", () => {
  it("Pas intéressé ou Projet abandonné exige un motif connu", () => {
    expect(issues(dropProjectInputValidator, { id: "p-1" })).toEqual([
      { path: ["reason"], message: expect.any(String) }
    ])
    expect(
      issues(dropProjectInputValidator, { id: "p-1", reason: "fatigue" })
    ).toEqual([{ path: ["reason"], message: expect.any(String) }])
    expect(
      issues(dropProjectInputValidator, { id: "p-1", reason: "price" })
    ).toBeUndefined()
  })
})

describe("PeopleQuery", () => {
  it("accepte une recherche de 200 caractères", () => {
    expect(
      issues(peopleQueryValidator, { type: "prospect", query: "a".repeat(200) })
    ).toBeUndefined()
  })

  it("refuse une recherche de plus de 200 caractères", () => {
    expect(
      issues(peopleQueryValidator, { type: "prospect", query: "a".repeat(201) })
    ).toMatchObject([{ path: ["query"] }])
  })
})
