import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter
} from "@tanstack/react-router"
import {
  cleanup,
  render,
  screen,
  waitFor,
  within
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { ClientsScreen } from "@/routes/clients/-components/clients-screen"
import {
  now,
  personSeed,
  seedIds,
  testRuntime
} from "@/services/__tests__/person-fixtures"
import {
  archivePerson,
  listPeople,
  type ClientFilter,
  type PeopleList
} from "@/services/person.service"

vi.mock("@/services/person.functions", () => ({}))

let run: ReturnType<typeof testRuntime>

beforeEach(() => {
  run = testRuntime({ people: personSeed(now) })
})

async function renderClients(
  search: { filtre?: ClientFilter; q?: string } = {}
) {
  const list: PeopleList = await run(
    listPeople({
      type: "client",
      filter: search.filtre,
      query: search.q
    })
  )
  const rootRoute = createRootRoute()
  const clients = createRoute({
    getParentRoute: () => rootRoute,
    path: "/clients",
    validateSearch: (raw: Record<string, unknown>) => raw,
    component: () => (
      <ClientsScreen
        list={list}
        person={null}
        filter={search.filtre ?? "all"}
        query={search.q ?? ""}
      />
    )
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([clients]),
    history: createMemoryHistory({ initialEntries: ["/clients"] })
  })
  render(<RouterProvider router={router} />)
  await screen.findByRole("heading", { name: "Clients" })
  return { router, list, user: userEvent.setup() }
}

describe("Écran Clients", () => {
  it("liste les clients avec leur projet, montant sous l'étape, et leur ancienneté", async () => {
    const { list } = await renderClients()

    expect(screen.getByText(`${list.total} clients`)).toBeTruthy()
    const table = within(screen.getByRole("table"))
    const elise = within(
      table.getByText("Élise Carpentier").closest("tr") as HTMLElement
    )
    expect(elise.getByText("Négociation")).toBeTruthy()
    expect(elise.getByText("7 200 €")).toBeTruthy()
    expect(elise.getByText("Client depuis mai 2024")).toBeTruthy()

    const hugo = within(
      table.getByText("Hugo Faure").closest("tr") as HTMLElement
    )
    expect(hugo.getByText("Pas de projet")).toBeTruthy()
  })

  it("montre un client archivé seulement avec le filtre Archivés", async () => {
    await run(archivePerson(seedIds.elise))

    const { list } = await renderClients()
    expect(screen.getByText(`${list.total} clients`)).toBeTruthy()
    expect(
      within(screen.getByRole("table")).queryByText("Élise Carpentier")
    ).toBeNull()
    cleanup()

    await renderClients({ filtre: "archived" })
    const table = within(screen.getByRole("table"))
    expect(table.getAllByRole("row").slice(1)).toHaveLength(1)
    expect(table.getByRole("row", { name: /Élise Carpentier/ })).toBeTruthy()
  })

  it("garde l'ordre du service : relance la plus proche, puis alphabétique", async () => {
    const { list } = await renderClients()

    const names = within(screen.getByRole("table"))
      .getAllByRole("row")
      .slice(1)
      .map((row) => row.querySelector("[data-name]")?.textContent)
    expect(names).toEqual(list.rows.map((row) => row.name))
  })

  it("ouvre la fiche en cliquant n'importe où sur la ligne", async () => {
    const { router, user } = await renderClients()

    const row = within(screen.getByRole("table"))
      .getByText("Élise Carpentier")
      .closest("tr") as HTMLElement
    await user.click(within(row).getByText("Négociation"))

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({
        personne: seedIds.elise
      })
    )
  })

  it("filtre par projet et cherche par nom", async () => {
    const { router, user } = await renderClients()

    await user.click(screen.getByRole("button", { name: "Sans projet" }))
    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({
        filtre: "without-project"
      })
    )

    await user.type(screen.getByLabelText("Rechercher"), "e")
    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ q: "e" })
    )
  })

  it("limite la recherche à 200 caractères", async () => {
    await renderClients()

    expect(
      (screen.getByLabelText("Rechercher") as HTMLInputElement).maxLength
    ).toBe(200)
  })

  it("annonce qu'aucune personne ne correspond", async () => {
    await renderClients({ q: "zzz" })

    expect(screen.getByText("Aucune personne ne correspond.")).toBeTruthy()
  })
})
