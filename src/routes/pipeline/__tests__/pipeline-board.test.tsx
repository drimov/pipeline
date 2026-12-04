import {
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { PipelineBoard } from "@/routes/pipeline/-components/pipeline-board"
import { testRuntime } from "@/services/__tests__/person-fixtures"
import {
  type Pipeline,
  type Stage,
  createPerson,
  getPerson,
  getPipeline,
  moveStage,
  savePerson
} from "@/services/person.service"

let run: ReturnType<typeof testRuntime>

beforeEach(() => {
  run = testRuntime()
})

async function addProspect(firstName: string, stage?: Stage, amount?: number) {
  const { id } = await run(
    createPerson({
      type: "prospect",
      firstName,
      lastName: "Test",
      phone: "06 12 34 56 78",
      followUp: "none"
    })
  )
  if (stage) await run(savePerson({ id, stage, amount }))
  return id
}

async function addClient(firstName: string, stage: Stage, amount?: number) {
  const { id } = await run(
    createPerson({
      type: "client",
      firstName,
      lastName: "Client",
      email: `${firstName.toLowerCase()}@exemple.fr`,
      followUp: "none"
    })
  )
  await run(savePerson({ id, stage, amount }))
  return id
}

function renderBoard({
  pipeline,
  onOpen = vi.fn(),
  onFilter = vi.fn(),
  onSort = vi.fn()
}: {
  pipeline: Pipeline
  onOpen?: (id: string, type: "prospect" | "client") => void
  onFilter?: (filter: "all" | "prospect" | "client") => void
  onSort?: (sort: "newest" | "oldest") => void
}) {
  const onMove = vi.fn()
  function Harness() {
    const [current, setCurrent] = useState(pipeline)
    return (
      <PipelineBoard
        pipeline={current}
        filter="all"
        sort="newest"
        stage="in-discussion"
        onFilter={onFilter}
        onSort={onSort}
        onStage={vi.fn()}
        onMove={async (id, stage) => {
          onMove(id, stage)
          await run(moveStage({ id: id, stage: stage }))
          setCurrent(await run(getPipeline()))
        }}
        onOpen={onOpen}
      />
    )
  }
  render(<Harness />)
  return { onMove, onOpen, user: userEvent.setup() }
}

function column(name: string) {
  return within(screen.getByRole("region", { name }))
}

describe("Pipeline", () => {
  it("affiche une colonne par étape avec son nombre et son total", async () => {
    await addProspect("Margaux", "negotiation", 4800)
    await addClient("Élise", "negotiation", 7200)
    await addProspect("Julien")

    renderBoard({ pipeline: await run(getPipeline()) })

    expect(screen.getByText("3 projets en cours")).toBeTruthy()
    const negotiation = column("Négociation")
    expect(
      negotiation.getByText("2", { selector: "[data-count]" })
    ).toBeTruthy()
    expect(
      negotiation.getByText("12 000 €", { selector: "[data-total]" })
    ).toBeTruthy()
    expect(negotiation.getByText("Margaux Test")).toBeTruthy()
    expect(column("À contacter").getByText("Julien Test")).toBeTruthy()
    expect(
      column("Signé").getByText(/Il y reste jusqu’à « Projet terminé »/)
    ).toBeTruthy()
  })

  it("passe une carte à l'étape suivante avec la flèche", async () => {
    const id = await addProspect("Julien")
    const { onMove, user } = renderBoard({
      pipeline: await run(getPipeline())
    })

    await user.click(
      screen.getByRole("button", { name: "Étape suivante pour Julien Test" })
    )

    expect(onMove).toHaveBeenCalledWith(id, "in-discussion")
    await waitFor(() =>
      expect(column("En discussion").getByText("Julien Test")).toBeTruthy()
    )
  })

  it("ne propose pas de revenir en À contacter pour un client", async () => {
    await addClient("Élise", "in-discussion")
    renderBoard({ pipeline: await run(getPipeline()) })

    const back = screen.getByRole("button", {
      name: "Étape précédente pour Élise Client"
    })
    expect(back.hasAttribute("disabled")).toBe(true)
  })

  it("ouvre la fiche au clic sur la carte, pas sur les flèches", async () => {
    const id = await addProspect("Margaux", "negotiation")
    const onOpen = vi.fn()
    const { onMove, user } = renderBoard({
      pipeline: await run(getPipeline()),
      onOpen
    })

    await user.click(
      screen.getByRole("button", { name: "Étape précédente pour Margaux Test" })
    )
    expect(onMove).toHaveBeenCalled()
    expect(onOpen).not.toHaveBeenCalled()

    await user.click(await screen.findByText("Margaux Test"))
    expect(onOpen).toHaveBeenCalledWith(id, "prospect")
  })

  it("résume l'étape choisie sous les onglets du téléphone", async () => {
    await addProspect("Thomas", "in-discussion", 3200)
    renderBoard({ pipeline: await run(getPipeline()) })

    const tabs = within(screen.getByRole("tablist", { name: "Étapes" }))
    expect(tabs.getByRole("tab", { name: "En discussion" })).toBeTruthy()
    expect(screen.getByText("En discussion · 1 · 3 200 €")).toBeTruthy()
  })

  it("glisse une carte d'En discussion dans Négociation", async () => {
    const id = await addProspect("Thomas", "in-discussion")
    const { onMove } = renderBoard({ pipeline: await run(getPipeline()) })

    const card = column("En discussion")
      .getByText("Thomas Test")
      .closest("[draggable]")
    const target = screen
      .getByRole("region", { name: "Négociation" })
      .querySelector("div")
    if (!card || !target) throw new Error("Carte ou colonne introuvable")
    fireEvent.dragStart(card, { dataTransfer: { setData: vi.fn() } })
    fireEvent.dragOver(target)
    fireEvent.drop(target)

    expect(onMove).toHaveBeenCalledWith(id, "negotiation")
    await waitFor(() =>
      expect(column("Négociation").getByText("Thomas Test")).toBeTruthy()
    )
    expect(column("En discussion").queryByText("Thomas Test")).toBeNull()
    expect((await run(getPerson(id)))?.history[0]?.text).toBe(
      "Passé en Négociation"
    )
  })

  it("inverse le tri et filtre Tout / Prospects / Clients", async () => {
    const onSort = vi.fn()
    const onFilter = vi.fn()
    const { user } = renderBoard({
      pipeline: await run(getPipeline()),
      onSort,
      onFilter
    })

    await user.click(screen.getByRole("button", { name: /Tri : plus récents/ }))
    expect(onSort).toHaveBeenCalledWith("oldest")

    await user.click(screen.getByRole("button", { name: "Clients" }))
    expect(onFilter).toHaveBeenCalledWith("client")
  })
})
