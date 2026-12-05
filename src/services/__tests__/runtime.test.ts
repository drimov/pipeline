import { Effect } from "effect"
import { describe, expect, it } from "vite-plus/test"

import {
  createPerson,
  getNavigationCounts,
  markDone
} from "@/services/person.service"
import { run } from "@/services/runtime"

describe("Runtime des fonctions serveur", () => {
  it("exécute un cas d'usage avec les couches de l'application", async () => {
    await run(
      createPerson({
        type: "prospect",
        firstName: "Léa",
        lastName: "Roy",
        phone: "06 12 34 56 78",
        followUp: "none"
      })
    )

    expect((await run(getNavigationCounts)).prospects).toBeGreaterThan(0)
  })

  it("transmet une règle métier enfreinte comme une erreur au message français", async () => {
    const failure = await run(markDone("inconnu")).catch(
      (error: unknown) => error
    )

    expect(failure).toBeInstanceOf(Error)
    expect(failure).toEqual(new Error("Personne introuvable"))
    expect(failure).not.toHaveProperty("_tag")
  })

  it("remplace une erreur imprévue par un message générique, sans détail interne", async () => {
    const failure = await run(
      Effect.die(new Error("SQLITE_CONSTRAINT: people.id"))
    ).catch((error: unknown) => error)

    expect(failure).toEqual(new Error("Une erreur inattendue est survenue."))
  })
})
