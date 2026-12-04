import { describe, expect, it } from "vite-plus/test"

import { getNavigationCounts, markDone } from "@/services/person.service"
import { run } from "@/services/runtime"

describe("Runtime des fonctions serveur", () => {
  it("exécute un cas d'usage avec les couches de l'application", async () => {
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
})
