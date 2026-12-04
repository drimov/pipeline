import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter
} from "@tanstack/react-router"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { describe, expect, it } from "vite-plus/test"

import {
  DashboardScreen,
  type DashboardView
} from "@/routes/tableau-de-bord/-components/dashboard-screen"
import { person, testRuntime } from "@/services/__tests__/person-fixtures"
import { getDashboard, type Dashboard } from "@/services/dashboard.service"

const margaux = person({
  firstName: "Margaux",
  lastName: "Besson",
  stage: "negotiation",
  amount: 4800,
  source: "referral",
  followUpReason: "Relancer le devis",
  followUpDate: "2026-12-01"
})
const elise = person({
  type: "client",
  firstName: "Élise",
  lastName: "Carpentier",
  stage: "negotiation",
  amount: 7200,
  source: "linkedin"
})
const camille = person({
  type: "client",
  firstName: "Camille",
  lastName: "Robin",
  stage: "signed",
  amount: 5600,
  source: "referral"
})
const nadia = person({
  firstName: "Nadia",
  lastName: "Benali",
  stage: "in-discussion",
  source: "linkedin",
  refusalReason: "timing",
  refusedOn: "2026-11-25"
})

function dashboard(): Promise<Dashboard> {
  return testRuntime({
    people: [margaux, elise, camille, nadia],
    signatures: [
      {
        id: "s1",
        personId: camille.id,
        signedOn: "2026-12-02",
        amount: 5600,
        source: "referral"
      },
      {
        id: "s2",
        personId: "old",
        signedOn: "2026-05-12",
        amount: 6200,
        source: "referral"
      }
    ],
    history: [
      {
        id: "h1",
        personId: nadia.id,
        date: "2026-11-25",
        kind: "refused",
        text: "Pas intéressé · Timing",
        reason: "timing"
      }
    ]
  })(getDashboard)
}

function renderDashboard(data: Dashboard, initialView: DashboardView) {
  function Harness() {
    const [view, setView] = useState<DashboardView>(initialView)
    return (
      <DashboardScreen dashboard={data} view={view} onViewChange={setView} />
    )
  }
  const rootRoute = createRootRoute()
  const page = (path: string) =>
    createRoute({ getParentRoute: () => rootRoute, path, component: Harness })
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      page("/"),
      page("/prospects"),
      page("/clients")
    ]),
    history: createMemoryHistory({ initialEntries: ["/"] })
  })
  render(<RouterProvider router={router} />)
  return userEvent.setup()
}

describe("Tableau de bord", () => {
  it("montre le mois : signé, en jeu, retards et plus gros projets", async () => {
    renderDashboard(await dashboard(), "month")

    expect(await screen.findByText("Décembre 2026")).toBeTruthy()
    const signed = screen.getByText("Signé ce mois-ci").parentElement!
    expect(within(signed).getByText("5 600 €")).toBeTruthy()
    const atStake = screen.getByText("En jeu").parentElement!
    expect(within(atStake).getByText("12 000 €")).toBeTruthy()
    const overdue = screen.getByText("Relances en retard").parentElement!
    expect(within(overdue).getByText("1")).toBeTruthy()
    expect(screen.getByText("Taux de signature 2026")).toBeTruthy()

    const biggest = screen.getAllByRole("link")
    expect(biggest[0]!.textContent).toContain("Élise Carpentier")
    expect(biggest[0]!.getAttribute("href")).toBe(
      `/clients?personne=${elise.id}`
    )
    expect(biggest[1]!.getAttribute("href")).toBe(
      `/prospects?personne=${margaux.id}`
    )
  })

  it("passe à « Ce qui marche » : sources et motifs de refus", async () => {
    const user = renderDashboard(await dashboard(), "month")

    await user.click(
      await screen.findByRole("button", { name: "Ce qui marche" })
    )

    expect(screen.getByText("Chiffre signé par source")).toBeTruthy()
    const topSource = screen.getByText(
      "Source qui rapporte le plus"
    ).parentElement!
    expect(within(topSource).getByText("Recommandation")).toBeTruthy()
    expect(screen.getByText("11 800 € · 2/2 · 100 %")).toBeTruthy()
    const reasons = screen
      .getByText("Pourquoi ça ne signe pas")
      .closest("section")!
    expect(within(reasons).getByText("Timing")).toBeTruthy()
  })

  it("montre l'année : total signé et graphique par mois", async () => {
    renderDashboard(await dashboard(), "year")

    expect(await screen.findByText("11 800 €")).toBeTruthy()
    const chart = screen.getByText(/Chiffre signé par mois en 2026/)
    expect(chart.textContent).toMatch(/mai 6\s200\s€/)
    expect(screen.getByText("Mois sans signature")).toBeTruthy()
  })

  it("montre sur « Le mois » le taux de signature de l'année, refus compris", async () => {
    renderDashboard(await dashboard(), "month")

    const rate = (await screen.findByText("Taux de signature 2026"))
      .parentElement!
    expect(within(rate).getByText("67 %")).toBeTruthy()
    expect(within(rate).getByText("2 signés, 1 refus")).toBeTruthy()
  })

  it("donne sur « Ce qui marche » le montant signé et le taux de chaque source, puis les refus par motif", async () => {
    renderDashboard(await dashboard(), "sources")

    const bySource = (
      await screen.findByText("Chiffre signé par source")
    ).closest("section")!
    expect(
      within(bySource).getByText(
        "Recommandation : 11 800 € signés, 2 signatures sur 2 réponses (100 %), 1 prospect en cours"
      )
    ).toBeTruthy()
    expect(
      within(bySource).getByText(
        "LinkedIn : 0 € signés, 0 signature sur 1 réponse (0 %), 0 prospect en cours"
      )
    ).toBeTruthy()
    const reasons = screen
      .getByText("Pourquoi ça ne signe pas")
      .closest("section")!
    expect(within(reasons).getByText("Timing : 1 refus")).toBeTruthy()
  })

  it("montre sur « L'année » la moyenne, le meilleur mois et les mois sans signature", async () => {
    renderDashboard(await dashboard(), "year")

    const tile = async (label: string) =>
      (await screen.findByText(label, { exact: true })).parentElement!
    expect(
      within(await tile("Moyenne par mois")).getByText("983 €")
    ).toBeTruthy()
    const best = await tile("Meilleur mois")
    expect(within(best).getByText("mai")).toBeTruthy()
    expect(within(best).getByText("6 200 €")).toBeTruthy()
    const without = await tile("Mois sans signature")
    expect(within(without).getByText("10")).toBeTruthy()
    expect(
      within(without).getByText(
        "janv., févr., mars, avr., juin, juil., août, sept., oct., nov."
      )
    ).toBeTruthy()
  })
})
