import { describe, expect, it } from "vite-plus/test"

import {
  clientsSearchValidator,
  prospectsSearchValidator
} from "@/services/search.validator"

type Validator = {
  "~standard": { validate: (input: unknown) => unknown }
}

function accepts(validator: Validator, input: unknown) {
  const result = validator["~standard"].validate(input) as {
    issues?: unknown[]
  }
  return result.issues === undefined
}

describe.each([
  ["Prospects", prospectsSearchValidator],
  ["Clients", clientsSearchValidator]
])("Recherche dans l'URL · %s", (_screen, validator) => {
  it("accepte une recherche de 200 caractères", () => {
    expect(accepts(validator, { q: "a".repeat(200) })).toBe(true)
  })

  it("refuse une recherche de plus de 200 caractères", () => {
    expect(accepts(validator, { q: "a".repeat(201) })).toBe(false)
  })
})
