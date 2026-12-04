import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter
} from "@tanstack/react-router"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { AppShell } from "@/routes/-components/app-shell"
import { PersonPanel } from "@/routes/-components/person-panel"
import { testRuntime } from "@/services/__tests__/person-fixtures"
import {
  archivePerson,
  createPerson,
  dropProject,
  editPersonDetails,
  findDuplicate,
  getPerson,
  getPipeline,
  listPeople,
  restorePerson,
  savePerson
} from "@/services/person.service"
import type {
  DuplicateQueryInput,
  NewPersonInput,
  PersonDetailsInput,
  SavePersonInput
} from "@/services/person.validator"

const fns = vi.hoisted(() => ({
  createPerson: vi.fn(),
  editPersonDetails: vi.fn(),
  findDuplicate: vi.fn(),
  savePerson: vi.fn(),
  dropProject: vi.fn(),
  finishProject: vi.fn(),
  setSignatureDate: vi.fn(),
  archivePerson: vi.fn(),
  restorePerson: vi.fn()
}))

vi.mock("@/services/person.functions", () => fns)

let run: ReturnType<typeof testRuntime>

beforeEach(() => {
  run = testRuntime()
  for (const fn of Object.values(fns)) fn.mockReset()
  fns.createPerson.mockImplementation(
    async ({ data }: { data: NewPersonInput }) =>
      (await run(createPerson(data))).id
  )
  fns.findDuplicate.mockImplementation(
    ({ data }: { data: DuplicateQueryInput }) => run(findDuplicate(data))
  )
  fns.editPersonDetails.mockImplementation(
    ({ data }: { data: PersonDetailsInput }) => run(editPersonDetails(data))
  )
  fns.savePerson.mockImplementation(({ data }: { data: SavePersonInput }) =>
    run(savePerson(data))
  )
  fns.archivePerson.mockImplementation(({ data }: { data: { id: string } }) =>
    run(archivePerson(data.id))
  )
  fns.restorePerson.mockImplementation(({ data }: { data: { id: string } }) =>
    run(restorePerson(data.id))
  )
  fns.dropProject.mockImplementation(
    ({ data }: { data: { id: string; reason: "price" } }) =>
      run(dropProject({ id: data.id, reason: data.reason }))
  )
})

function renderInRouter(ui: () => ReactNode) {
  const rootRoute = createRootRoute()
  const page = (path: string) =>
    createRoute({ getParentRoute: () => rootRoute, path, component: ui })
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      page("/"),
      page("/prospects"),
      page("/clients")
    ]),
    history: createMemoryHistory({ initialEntries: ["/"] })
  })
  render(<RouterProvider router={router} />)
  return { router, user: userEvent.setup() }
}

const counts = { todayRemaining: 3, openDeals: 7, prospects: 6, clients: 5 }

describe("Coque de l'application", () => {
  it("affiche la navigation avec ses compteurs", async () => {
    renderInRouter(() => <AppShell counts={counts}>Contenu</AppShell>)

    const nav = within(
      await screen.findByRole("navigation", { name: "Navigation principale" })
    )
    expect(nav.getByRole("link", { name: /Aujourd’hui\s*3/ })).toBeTruthy()
    expect(nav.getByRole("link", { name: /Pipeline\s*7/ })).toBeTruthy()
    expect(nav.getByRole("link", { name: /Prospects\s*6/ })).toBeTruthy()
    expect(nav.getByRole("link", { name: /Clients\s*5/ })).toBeTruthy()
    expect(nav.getByRole("link", { name: "Tableau de bord" })).toBeTruthy()
  })

  it("refuse une personne sans téléphone ni email, puis l'ajoute dans Prospects", async () => {
    const { router, user } = renderInRouter(() => (
      <AppShell counts={counts}>Contenu</AppShell>
    ))

    await user.click(
      await screen.findByRole("button", { name: "Nouvelle personne" })
    )
    const dialog = within(
      screen.getByRole("dialog", { name: "Nouvelle personne" })
    )
    await user.type(dialog.getByLabelText("Prénom"), "Léa")
    await user.type(dialog.getByLabelText("Nom"), "Roy")
    await user.click(dialog.getByRole("button", { name: "Ajouter" }))

    expect(
      await dialog.findByText("Indique au moins un téléphone ou un email.")
    ).toBeTruthy()
    expect(fns.createPerson).not.toHaveBeenCalled()

    await user.type(dialog.getByLabelText("Téléphone"), "06 12 34 56 78")
    await user.click(dialog.getByRole("button", { name: "Ajouter" }))

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/prospects")
    )
    const [created] = await run(listPeople({ type: "prospect" })).then(
      (list) => list.rows
    )
    expect(created).toMatchObject({ name: "Léa Roy", stage: "to-contact" })
    expect(router.state.location.search).toEqual({ personne: created?.id })
  })

  it("prévient d'un doublon sans bloquer", async () => {
    await run(
      createPerson({
        type: "prospect",
        firstName: "Margaux",
        lastName: "Besson",
        phone: "06 12 48 90 33",
        followUp: "none"
      })
    )
    const { user } = renderInRouter(() => (
      <AppShell counts={counts}>Contenu</AppShell>
    ))

    await user.click(
      await screen.findByRole("button", { name: "Nouvelle personne" })
    )
    await user.type(screen.getByLabelText("Téléphone"), "0612489033")
    await user.tab()

    expect(
      await screen.findByText(/Margaux Besson existe déjà \(même téléphone\)/)
    ).toBeTruthy()
  })

  it("sans authentification, ne propose pas de se déconnecter", async () => {
    renderInRouter(() => <AppShell counts={counts}>Contenu</AppShell>)

    await screen.findByRole("navigation", { name: "Navigation principale" })
    expect(screen.queryByRole("button", { name: "Se déconnecter" })).toBeNull()
  })

  it("avec l'authentification, Se déconnecter est proposé dans la barre latérale et à côté du thème", async () => {
    const onSignOut = vi.fn()
    const { user } = renderInRouter(() => (
      <AppShell counts={counts} onSignOut={onSignOut}>
        Contenu
      </AppShell>
    ))

    const buttons = await screen.findAllByRole("button", {
      name: "Se déconnecter"
    })
    expect(buttons).toHaveLength(3)
    for (const button of buttons) await user.click(button)
    expect(onSignOut).toHaveBeenCalledTimes(3)
  })
})

describe("Fiche d'une personne", () => {
  async function renderPanel(prepare?: (id: string) => Promise<void>) {
    const created = await run(
      createPerson({
        type: "prospect",
        firstName: "Margaux",
        lastName: "Besson",
        phone: "06 12 48 90 33",
        followUp: "none"
      })
    )
    await prepare?.(created.id)
    const detail = await run(getPerson(created.id))
    const view = renderInRouter(() =>
      detail ? <PersonPanel person={detail} /> : null
    )
    await screen.findByRole("heading", { name: "Margaux Besson" })
    return { ...view, id: created.id }
  }

  it("n'applique l'étape choisie qu'avec Enregistrer", async () => {
    const { user, id } = await renderPanel()

    await user.click(screen.getByRole("button", { name: /^En discussion$/ }))
    expect(fns.savePerson).not.toHaveBeenCalled()
    expect(screen.getByText(/validée avec Enregistrer/)).toBeTruthy()

    await user.click(screen.getByRole("button", { name: "Enregistrer" }))

    await waitFor(() =>
      expect(fns.savePerson).toHaveBeenCalledWith({
        data: { id, stage: "in-discussion" }
      })
    )
  })

  it("enregistre le montant saisi avec Enregistrer", async () => {
    const { user, id } = await renderPanel(async (id) => {
      await run(savePerson({ id, stage: "in-discussion" }))
    })

    await user.type(screen.getByLabelText("Montant estimé du projet"), "4800")
    expect(fns.savePerson).not.toHaveBeenCalled()
    await user.click(screen.getByRole("button", { name: "Enregistrer" }))

    await waitFor(() =>
      expect(fns.savePerson).toHaveBeenCalledWith({
        data: { id, amount: 4800 }
      })
    )
    const pipeline = await run(getPipeline())
    expect(pipeline.columns[1]).toMatchObject({ count: 1, total: 4800 })
    expect(pipeline.columns[1]?.cards[0]?.amount).toBe(4800)
  })

  it("ne propose pas « À contacter » à un client", async () => {
    const client = await run(
      createPerson({
        type: "client",
        firstName: "Élise",
        lastName: "Carpentier",
        email: "elise@exemple.fr",
        followUp: "none"
      })
    )
    await run(savePerson({ id: client.id, stage: "in-discussion" }))
    const detail = await run(getPerson(client.id))
    renderInRouter(() => (detail ? <PersonPanel person={detail} /> : null))

    const stages = within(await screen.findByRole("list", { name: "Étape" }))
    expect(
      stages.getAllByRole("button").map((button) => button.textContent)
    ).toEqual(["Pas de projet", "En discussion", "Négociation", "Signé"])
    expect(stages.queryByRole("button", { name: "À contacter" })).toBeNull()
  })

  it("affiche la date de signature dès que le projet est signé", async () => {
    const lead = await run(
      createPerson({
        type: "prospect",
        firstName: "Margaux",
        lastName: "Besson",
        phone: "06 12 48 90 33",
        followUp: "none"
      })
    )
    const rootRoute = createRootRoute()
    const panelRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: "/",
      loader: () => run(getPerson(lead.id)),
      component: function Panel() {
        const detail = panelRoute.useLoaderData()
        return detail ? <PersonPanel person={detail} /> : null
      }
    })
    const router = createRouter({
      routeTree: rootRoute.addChildren([panelRoute]),
      history: createMemoryHistory({ initialEntries: ["/"] })
    })
    render(<RouterProvider router={router} />)
    const user = userEvent.setup()
    await screen.findByRole("heading", { name: "Margaux Besson" })

    await user.click(screen.getByRole("button", { name: "Signé" }))
    await user.click(screen.getByRole("button", { name: "Enregistrer" }))

    expect(
      (await screen.findByLabelText<HTMLInputElement>("Date de signature"))
        .value
    ).toBe("2026-12-04")
  })

  it("affiche l'historique daté, du plus récent au plus ancien", async () => {
    await renderPanel(async (id) => {
      await run(savePerson({ id, note: "Rappeler après les fêtes" }))
    })

    const history = screen.getByRole("region", { name: "Historique" })
    const entries = within(history).getAllByRole("listitem")
    expect(entries.map((entry) => entry.textContent)).toEqual([
      "ven. 4 déc.Rappeler après les fêtes",
      "ven. 4 déc.Ajouté"
    ])
  })

  it("enregistre « À savoir »", async () => {
    const { user, id } = await renderPanel()
    const save = screen.getByRole("button", { name: "Enregistrer" })
    expect(save.hasAttribute("disabled")).toBe(true)

    await user.type(
      screen.getByLabelText("À savoir"),
      "Décide avec son associé."
    )
    await user.click(save)

    await waitFor(() =>
      expect(fns.savePerson).toHaveBeenCalledWith({
        data: { id, about: "Décide avec son associé." }
      })
    )
    expect((await run(getPerson(id)))?.about).toBe("Décide avec son associé.")
  })

  it("planifie une relance pour demain avec Enregistrer", async () => {
    const { user, id } = await renderPanel()

    await user.click(
      screen.getByRole("button", { name: "+ Planifier une relance" })
    )
    await user.type(screen.getByLabelText("Motif"), "Envoyer le devis")
    await user.click(screen.getByRole("button", { name: "Demain" }))
    await user.type(screen.getByLabelText("Heure (facultatif)"), "09:30")
    await user.click(screen.getByRole("button", { name: "Enregistrer" }))

    await waitFor(() =>
      expect(fns.savePerson).toHaveBeenCalledWith({
        data: {
          id,
          followUpReason: "Envoyer le devis",
          followUpDate: "2026-12-05",
          followUpTime: "09:30"
        }
      })
    )
    expect((await run(getPerson(id)))?.followUp).toMatchObject({
      reason: "Envoyer le devis",
      date: "2026-12-05",
      time: "09:30"
    })
  })

  it("« Modifier » sur la prochaine action préremplit motif, date et heure, et garde le motif", async () => {
    const { user, id } = await renderPanel(async (id) => {
      await run(
        savePerson({
          id,
          followUpReason: "Envoyer le devis",
          followUpDate: "2026-12-09",
          followUpTime: "14:30"
        })
      )
    })

    await user.click(
      within(
        screen.getByRole("region", { name: "Prochaine action" })
      ).getByRole("button", { name: "Modifier" })
    )

    expect(screen.getByLabelText<HTMLInputElement>("Motif").value).toBe(
      "Envoyer le devis"
    )
    expect(screen.getByLabelText<HTMLInputElement>("Ou une date").value).toBe(
      "2026-12-09"
    )
    expect(
      screen.getByLabelText<HTMLInputElement>("Heure (facultatif)").value
    ).toBe("14:30")

    await user.click(screen.getByRole("button", { name: "Demain" }))
    await user.click(screen.getByRole("button", { name: "Enregistrer" }))

    await waitFor(() =>
      expect(fns.savePerson).toHaveBeenCalledWith({
        data: {
          id,
          followUpReason: "Envoyer le devis",
          followUpDate: "2026-12-05",
          followUpTime: "14:30"
        }
      })
    )
  })

  it("exige un motif avant « Pas intéressé »", async () => {
    const { user, id } = await renderPanel()

    await user.click(screen.getByRole("button", { name: "Pas intéressé" }))
    const confirm = screen.getByRole("button", { name: "Confirmer" })
    expect(confirm.hasAttribute("disabled")).toBe(true)

    await user.click(screen.getByRole("button", { name: "Timing" }))
    await user.click(confirm)

    await waitFor(() =>
      expect(fns.dropProject).toHaveBeenCalledWith({
        data: { id, reason: "timing" }
      })
    )
  })

  it("Projet abandonné d'un client exige un motif et l'envoie", async () => {
    const client = await run(
      createPerson({
        type: "client",
        firstName: "Élise",
        lastName: "Carpentier",
        email: "elise@exemple.fr",
        followUp: "none"
      })
    )
    await run(savePerson({ id: client.id, stage: "in-discussion" }))
    const detail = await run(getPerson(client.id))
    const { user } = renderInRouter(() =>
      detail ? <PersonPanel person={detail} /> : null
    )

    await user.click(
      await screen.findByRole("button", { name: "Projet abandonné" })
    )
    expect(screen.queryByRole("button", { name: "Pas intéressé" })).toBeNull()
    const confirm = screen.getByRole("button", { name: "Confirmer" })
    expect(confirm.hasAttribute("disabled")).toBe(true)
    await user.click(screen.getByRole("button", { name: "Timing" }))
    await user.click(confirm)

    await waitFor(() =>
      expect(fns.dropProject).toHaveBeenCalledWith({
        data: { id: client.id, reason: "timing" }
      })
    )
    expect(await run(getPerson(client.id))).toMatchObject({
      type: "client",
      stage: null
    })
  })

  it("ne propose ni Pas intéressé ni Projet abandonné pour un projet signé", async () => {
    await renderPanel(async (id) => {
      await run(savePerson({ id, stage: "signed" }))
    })

    expect(
      await screen.findByRole("button", { name: "Projet terminé" })
    ).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Pas intéressé" })).toBeNull()
    expect(
      screen.queryByRole("button", { name: "Projet abandonné" })
    ).toBeNull()
  })

  it("archive la fiche avec « Archiver cette fiche »", async () => {
    const { user, id } = await renderPanel()

    await user.click(
      screen.getByRole("button", { name: "Archiver cette fiche" })
    )

    await waitFor(() =>
      expect(fns.archivePerson).toHaveBeenCalledWith({ data: { id } })
    )
    expect((await run(getPerson(id)))?.archived).toBe(true)
  })

  it("une fiche archivée l'annonce et se restaure avec « Restaurer »", async () => {
    const { user, id } = await renderPanel(async (id) => {
      await run(archivePerson(id))
    })

    expect(screen.getByText(/^Archivé · /)).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "Archiver cette fiche" })
    ).toBeNull()
    await user.click(screen.getByRole("button", { name: "Restaurer" }))

    await waitFor(() =>
      expect(fns.restorePerson).toHaveBeenCalledWith({ data: { id } })
    )
    expect((await run(getPerson(id)))?.archived).toBe(false)
  })

  async function openEditForm(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole("button", { name: "Modifier" }))
    return within(
      await screen.findByRole("dialog", { name: "Modifier la personne" })
    )
  }

  it("enregistre un nouveau téléphone depuis « Modifier »", async () => {
    const { user, id } = await renderPanel()

    const form = await openEditForm(user)
    expect(form.getByLabelText<HTMLInputElement>("Prénom").value).toBe(
      "Margaux"
    )
    const phone = form.getByLabelText<HTMLInputElement>("Téléphone")
    expect(phone.value).toBe("06 12 48 90 33")
    await user.clear(phone)
    await user.type(phone, "07 98 76 54 32")
    await user.click(form.getByRole("button", { name: "Enregistrer" }))

    await waitFor(() =>
      expect(fns.editPersonDetails).toHaveBeenCalledWith({
        data: expect.objectContaining({ id, phone: "07 98 76 54 32" })
      })
    )
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Modifier la personne" })
      ).toBeNull()
    )
    const detail = await run(getPerson(id))
    expect(detail?.phone).toBe("07 98 76 54 32")
    expect(detail?.history[0]?.text).toBe("Coordonnées modifiées")
  })

  it("refuse de vider téléphone et email", async () => {
    const { user } = await renderPanel()

    const form = await openEditForm(user)
    await user.clear(form.getByLabelText("Téléphone"))
    await user.click(form.getByRole("button", { name: "Enregistrer" }))

    expect(
      await form.findByText("Indique au moins un téléphone ou un email.")
    ).toBeTruthy()
    expect(fns.editPersonDetails).not.toHaveBeenCalled()
  })

  it("ne signale pas la personne elle-même comme doublon", async () => {
    await run(
      createPerson({
        type: "client",
        firstName: "Hugo",
        lastName: "Faure",
        phone: "07 11 22 33 44",
        followUp: "none"
      })
    )
    const { user, id } = await renderPanel()

    const form = await openEditForm(user)
    await user.click(form.getByLabelText("Prénom"))
    await user.tab()
    await user.click(form.getByLabelText("Téléphone"))
    await user.tab()

    await waitFor(() =>
      expect(fns.findDuplicate).toHaveBeenCalledWith({
        data: expect.objectContaining({ excludeId: id })
      })
    )
    expect(form.queryByText(/Doublon possible/)).toBeNull()

    const phone = form.getByLabelText("Téléphone")
    await user.clear(phone)
    await user.type(phone, "0711223344")
    await user.tab()

    expect(
      await form.findByText(/Hugo Faure existe déjà \(même téléphone\)/)
    ).toBeTruthy()
  })
})
