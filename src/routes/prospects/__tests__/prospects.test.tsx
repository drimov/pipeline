import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter
} from "@tanstack/react-router"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { ProspectsScreen } from "@/routes/prospects/-components/prospects-screen"
import {
  type Person,
  now,
  person,
  repositories
} from "@/services/__tests__/person-fixtures"
import {
  type PersonService,
  type ProspectFilter,
  createPersonService
} from "@/services/person.service"

vi.mock("@/services/person.functions", () => ({}))

const prospect = (overrides: Partial<Person>) =>
  person({ phone: "06 00 00 00 00", ...overrides })

const rows = [
  prospect({
    id: "margaux",
    firstName: "Margaux",
    lastName: "Besson",
    company: "Atelier Besson",
    stage: "negotiation",
    amount: 4800,
    followUpReason: "Relancer le devis du site vitrine",
    followUpDate: "2026-12-01"
  }),
  prospect({
    id: "nadia",
    firstName: "Nadia",
    lastName: "Benali",
    company: "Benali Conseil",
    stage: "in-discussion",
    refusalReason: "timing",
    refusedOn: "2026-11-25"
  }),
  prospect({ id: "julien", firstName: "Julien", lastName: "Roux" }),
  prospect({
    id: "paul",
    firstName: "Paul",
    lastName: "Lefèvre",
    archivedAt: "2026-11-02"
  })
]

let service: PersonService

beforeEach(() => {
  service = createPersonService(repositories({ people: rows }), now)
})

async function renderScreen(filter: ProspectFilter = "all", query = "") {
  const list = await service.listPeople({ type: "prospect", filter, query })
  const rootRoute = createRootRoute()
  const page = createRoute({
    getParentRoute: () => rootRoute,
    path: "/prospects",
    component: () => (
      <ProspectsScreen
        list={list}
        person={null}
        filter={filter}
        query={query}
      />
    )
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([page]),
    history: createMemoryHistory({ initialEntries: ["/prospects"] })
  })
  render(<RouterProvider router={router} />)
  await screen.findByRole("heading", { name: "Prospects" })
  return { router, user: userEvent.setup() }
}

describe("Écran Prospects", () => {
  it("liste les prospects actifs avec leur étape, leur montant et leur état", async () => {
    await renderScreen()

    expect(screen.getByText("3 prospects")).toBeTruthy()
    const table = within(screen.getByRole("table"))
    const names = table
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getAllByRole("cell")[0]?.textContent)
    expect(names[0]).toContain("Margaux Besson")
    expect(names.some((name) => name?.includes("Paul Lefèvre"))).toBe(false)

    const margaux = table.getByRole("row", { name: /Margaux Besson/ })
    expect(within(margaux).getByText("Négociation")).toBeTruthy()
    expect(within(margaux).getByText("4 800 €")).toBeTruthy()
    expect(
      within(margaux).getByText(/Relancer le devis du site vitrine/)
    ).toBeTruthy()
    expect(within(margaux).getByText("En cours")).toBeTruthy()

    const nadia = table.getByRole("row", { name: /Nadia Benali/ })
    expect(within(nadia).getByText("Pas intéressé · Timing")).toBeTruthy()
  })

  it("filtre par état", async () => {
    const { router, user } = await renderScreen()

    await user.click(screen.getByRole("button", { name: "Pas intéressés" }))

    expect(router.state.location.search).toMatchObject({
      filtre: "not-interested"
    })
  })

  it("montre les archivés avec le filtre Archivés", async () => {
    await renderScreen("archived")

    const table = within(screen.getByRole("table"))
    expect(table.getByRole("row", { name: /Paul Lefèvre/ })).toBeTruthy()
    expect(table.queryByRole("row", { name: /Margaux Besson/ })).toBeNull()
  })

  it("ouvre la fiche en cliquant n'importe où sur la ligne", async () => {
    const { router, user } = await renderScreen()

    const row = within(screen.getByRole("table")).getByRole("row", {
      name: /Margaux Besson/
    })
    await user.click(within(row).getByText("4 800 €"))

    expect(router.state.location.search).toMatchObject({ personne: "margaux" })
  })

  it("annonce une recherche sans résultat", async () => {
    await renderScreen("all", "zzz")

    expect(screen.getByText("Aucune personne ne correspond.")).toBeTruthy()
  })
})
