import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter
} from "@tanstack/react-router"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { TodayScreen } from "@/routes/(today)/-components/today-screen"
import {
  type Person,
  person as basePerson,
  testRuntime
} from "@/services/__tests__/person-fixtures"
import {
  getToday,
  markDone,
  postpone,
  undoDone
} from "@/services/person.service"

const fns = vi.hoisted(() => ({
  markDone: vi.fn(),
  undoDone: vi.fn(),
  postpone: vi.fn()
}))

vi.mock("@/services/person.functions", () => fns)

function person(overrides: Partial<Person>): Person {
  return basePerson({
    phone: "06 12 48 90 33",
    followUpReason: "Premier appel",
    followUpDate: "2026-12-04",
    ...overrides
  })
}

const rows = [
  person({
    id: "margaux",
    firstName: "Margaux",
    lastName: "Besson",
    company: "Atelier Besson",
    stage: "negotiation",
    followUpReason: "Relancer le devis du site vitrine",
    followUpDate: "2026-12-01"
  }),
  person({
    id: "hugo",
    type: "client",
    firstName: "Hugo",
    lastName: "Faure",
    company: "Faure Ébénisterie",
    stage: null,
    clientSince: "2025-03",
    followUpReason: "Demander un avis Google"
  }),
  person({
    id: "thomas",
    firstName: "Thomas",
    lastName: "Nguyen",
    stage: "in-discussion",
    followUpReason: "Envoyer les exemples de menus",
    followUpTime: "14:30"
  }),
  person({
    id: "later",
    firstName: "Antoine",
    lastName: "Petit",
    followUpDate: "2026-12-09"
  })
]

let run: ReturnType<typeof testRuntime>

function setup(people: Person[]) {
  run = testRuntime({ people })
  fns.markDone.mockImplementation(({ data }: { data: { id: string } }) =>
    run(markDone(data.id))
  )
  fns.undoDone.mockImplementation(({ data }: { data: { id: string } }) =>
    run(undoDone(data.id))
  )
  fns.postpone.mockImplementation(({ data }: { data: { id: string } }) =>
    run(postpone(data.id))
  )

  const rootRoute = createRootRoute()
  const page = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    validateSearch: (search: Record<string, unknown>) => ({
      personne:
        typeof search.personne === "string" ? search.personne : undefined
    }),
    loader: () => run(getToday),
    component: function Page() {
      return <TodayScreen today={page.useLoaderData()} person={null} />
    }
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([page]),
    history: createMemoryHistory({ initialEntries: ["/"] })
  })
  render(<RouterProvider router={router} />)
  return { router, user: userEvent.setup() }
}

beforeEach(() => {
  for (const fn of Object.values(fns)) fn.mockReset()
})

describe("Écran Aujourd'hui", () => {
  it("montre les relances en retard puis celles du jour, sans celles à venir", async () => {
    setup(rows)

    const overdue = await screen.findByRole("region", { name: /En retard/ })
    const today = screen.getByRole("region", { name: /Aujourd’hui/ })

    expect(within(overdue).getByText("Margaux Besson")).toBeTruthy()
    expect(within(today).getByText("Hugo Faure")).toBeTruthy()
    expect(within(today).getByText("Thomas Nguyen")).toBeTruthy()
    expect(screen.queryByText("Antoine Petit")).toBeNull()
    expect(
      screen.getByText(/3 personnes restantes, dont 1 en retard/)
    ).toBeTruthy()
  })

  it("le groupe « En retard » vient avant « Aujourd’hui »", async () => {
    setup(rows)

    const overdue = await screen.findByRole("region", { name: /En retard/ })
    const today = screen.getByRole("region", { name: /Aujourd’hui/ })

    expect(
      overdue.compareDocumentPosition(today) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  it("affiche le type, l’étape s’il y a un projet, et l’heure de la relance", async () => {
    setup(rows)

    const hugo = await screen.findByRole("listitem", { name: /Hugo Faure/ })
    expect(within(hugo).getByText("Client")).toBeTruthy()
    expect(within(hugo).queryByText("Pas de projet")).toBeNull()

    const margaux = screen.getByRole("listitem", { name: /Margaux Besson/ })
    expect(within(margaux).getByText("Prospect")).toBeTruthy()
    expect(within(margaux).getByText("Négociation")).toBeTruthy()
    expect(within(margaux).getByText("il y a 3 j")).toBeTruthy()

    const thomas = screen.getByRole("listitem", { name: /Thomas Nguyen/ })
    expect(within(thomas).getByText("aujourd’hui à 14:30")).toBeTruthy()
    expect(
      within(thomas)
        .getByRole("link", { name: "Appeler Thomas Nguyen" })
        .getAttribute("href")
    ).toBe("tel:0612489033")
  })

  it("« Fait » grise la ligne et masque « Demain », « Fait ✓ » l’annule", async () => {
    const { user } = setup(rows)
    const hugo = await screen.findByRole("listitem", { name: /Hugo Faure/ })

    await user.click(within(hugo).getByRole("button", { name: "Fait" }))

    await waitFor(() =>
      expect(within(hugo).getByRole("button", { name: "Fait ✓" })).toBeTruthy()
    )
    expect(within(hugo).queryByRole("button", { name: "Demain" })).toBeNull()
    expect(screen.getByText(/2 personnes restantes/)).toBeTruthy()

    await user.click(within(hugo).getByRole("button", { name: "Fait ✓" }))

    await waitFor(() =>
      expect(within(hugo).getByRole("button", { name: "Demain" })).toBeTruthy()
    )
  })

  it("« Demain » retire la ligne sans ouvrir la fiche", async () => {
    const { router, user } = setup(rows)
    const thomas = await screen.findByRole("listitem", {
      name: /Thomas Nguyen/
    })

    await user.click(within(thomas).getByRole("button", { name: "Demain" }))

    await waitFor(() => expect(screen.queryByText("Thomas Nguyen")).toBeNull())
    expect(router.state.location.search).toEqual({})
  })

  it("un clic sur la ligne ouvre la fiche de la personne", async () => {
    const { router, user } = setup(rows)
    const margaux = await screen.findByRole("listitem", {
      name: /Margaux Besson/
    })

    await user.click(
      within(margaux).getByText("Relancer le devis du site vitrine")
    )

    await waitFor(() =>
      expect(router.state.location.search).toEqual({ personne: "margaux" })
    )
  })

  it("annonce une journée libre quand personne n’est à appeler", async () => {
    setup([rows[3] as Person])

    expect(
      await screen.findByText("Personne à appeler. Belle journée.")
    ).toBeTruthy()
  })
})
