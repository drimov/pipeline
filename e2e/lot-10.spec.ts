import { expect, test, type Locator, type Page } from "@playwright/test"

type NewPerson = {
  type?: "Prospect" | "Client existant"
  name: string
  followUp?: "Aujourd’hui"
}

let sequence = 0

function uniqueName(firstName: string) {
  sequence += 1
  return `${firstName} Archive-${Date.now().toString(36)}${sequence}`
}

async function hideDevtools(page: Page) {
  // The dev-only TanStack devtools trigger covers buttons at some widths.
  await page.addStyleTag({
    content: '[data-testid="tanstack_devtools"] { display: none }'
  })
}

async function addPerson(page: Page, person: NewPerson) {
  await hideDevtools(page)
  const dialog = page.getByRole("dialog", { name: "Nouvelle personne" })
  // A click landing before hydration is ignored: retry until the dialog opens.
  await expect(async () => {
    await page.getByRole("button", { name: "Nouvelle personne" }).click()
    await expect(dialog).toBeVisible({ timeout: 1_000 })
  }).toPass()
  if (person.type)
    await dialog.getByRole("button", { name: person.type }).click()
  const [firstName = "", lastName = ""] = person.name.split(" ")
  await dialog.getByLabel("Prénom", { exact: true }).fill(firstName)
  await dialog.getByLabel("Nom", { exact: true }).fill(lastName)
  await dialog.getByLabel("Téléphone", { exact: true }).fill("06 11 22 33 44")
  if (person.followUp) {
    await dialog.getByLabel("Première relance").click()
    await page.getByRole("option", { name: person.followUp }).click()
  }
  await dialog.getByRole("button", { name: /^Ajouter/ }).click()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(/personne=/)
  return new URL(page.url()).searchParams.get("personne") ?? ""
}

const fiche = (page: Page, name: string) =>
  page.getByRole("complementary", { name })

const stageButton = (panel: Locator, stage: string) =>
  panel
    .getByRole("list", { name: "Étape" })
    .getByRole("button", { name: stage, exact: true })

const history = (panel: Locator) =>
  panel.getByRole("region", { name: "Historique" }).getByRole("listitem")

type List = "prospects" | "clients"

async function openFiche(page: Page, list: List, id: string) {
  await page.goto(`/${list}?personne=${id}`)
  await hideDevtools(page)
}

async function saveStage(panel: Locator, stage: string) {
  // A click landing before hydration is ignored: retry until the choice shows.
  await expect(async () => {
    await stageButton(panel, stage).click()
    await expect(panel.getByText(/validée avec Enregistrer/)).toBeVisible({
      timeout: 1_000
    })
  }).toPass()
  await panel.getByRole("button", { name: "Enregistrer" }).click()
  await expect(panel.getByText(/validée avec Enregistrer/)).toHaveCount(0)
}

async function archive(panel: Locator) {
  // A click landing before hydration is ignored: retry until the panel says so.
  await expect(async () => {
    await panel.getByRole("button", { name: "Archiver cette fiche" }).click()
    await expect(panel.getByRole("button", { name: "Restaurer" })).toBeVisible({
      timeout: 1_000
    })
  }).toPass()
}

async function restore(panel: Locator) {
  await expect(async () => {
    await panel.getByRole("button", { name: "Restaurer" }).click()
    await expect(
      panel.getByRole("button", { name: "Archiver cette fiche" })
    ).toBeVisible({ timeout: 1_000 })
  }).toPass()
}

const listRow = (page: Page, list: List, name: string) =>
  page
    .getByRole("region", {
      name: list === "prospects" ? "Prospects" : "Clients",
      exact: true
    })
    .getByRole("row", { name: new RegExp(name) })

const todayRow = (page: Page, name: string) =>
  page
    .getByRole("region", { name: "Qui appeler aujourd’hui" })
    .getByRole("listitem", { name })

const column = (page: Page, stage: string) =>
  page.getByRole("region", { name: stage, exact: true })

const pipelineCard = (page: Page, name: string) =>
  page.locator("[draggable]", { hasText: name })

const numberIn = async (locator: Locator) =>
  Number((await locator.textContent())?.replace(/\D/g, ""))

const navCount = (page: Page, label: string) =>
  numberIn(
    page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("link", { name: new RegExp(`^${label}`) })
  )

const listTotal = (page: Page, list: List) =>
  numberIn(page.getByText(new RegExp(`^\\d+ ${list}$`)))

async function counters(page: Page) {
  await page.goto("/pipeline")
  await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible()
  const toContact = await numberIn(
    column(page, "À contacter").locator("[data-count]")
  )
  await page.goto("/prospects")
  await expect(page.getByRole("heading", { name: "Prospects" })).toBeVisible()
  return {
    today: await navCount(page, "Aujourd’hui"),
    pipeline: await navCount(page, "Pipeline"),
    prospects: await navCount(page, "Prospects"),
    prospectsTotal: await listTotal(page, "prospects"),
    toContact
  }
}

test("une personne archivée quitte Aujourd'hui, le pipeline et les listes, et n'est plus comptée", async ({
  page
}) => {
  const name = uniqueName("Margaux")
  await page.goto("/")
  const id = await addPerson(page, { name, followUp: "Aujourd’hui" })
  await expect(todayRow(page, name)).toBeVisible()
  const before = await counters(page)

  await openFiche(page, "prospects", id)
  await archive(fiche(page, name))

  expect(await counters(page)).toEqual({
    today: before.today - 1,
    pipeline: before.pipeline - 1,
    prospects: before.prospects - 1,
    prospectsTotal: before.prospectsTotal - 1,
    toContact: before.toContact - 1
  })
  await page.goto(`/prospects?q=${encodeURIComponent(name)}`)
  await expect(page.getByText("Aucune personne ne correspond.")).toBeVisible()
  await page.goto("/pipeline")
  await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible()
  await expect(pipelineCard(page, name)).toHaveCount(0)
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
  await expect(todayRow(page, name)).toHaveCount(0)
})

test("le filtre « Archivés » montre le prospect archivé, et « Restaurer » le remet à sa place", async ({
  page
}) => {
  const name = uniqueName("Thomas")
  await page.goto("/prospects")
  const id = await addPerson(page, { name })
  await openFiche(page, "prospects", id)
  await saveStage(fiche(page, name), "Négociation")
  await archive(fiche(page, name))

  await page.goto(`/prospects?filtre=archived&q=${encodeURIComponent(name)}`)
  await expect(listRow(page, "prospects", name)).toContainText("Archivé")
  await hideDevtools(page)
  const panel = fiche(page, name)
  // A click landing before hydration is ignored: retry until the panel opens.
  await expect(async () => {
    await listRow(page, "prospects", name).click()
    await expect(panel).toBeVisible({ timeout: 1_000 })
  }).toPass()
  await expect(panel).toContainText("Masqué d’Aujourd’hui")
  await restore(panel)

  await page.reload()
  await expect(stageButton(panel, "Négociation")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(history(panel).nth(0)).toHaveText(/Restauré/)
  await expect(history(panel).nth(1)).toHaveText(/Archivé/)
  await page.goto(`/prospects?q=${encodeURIComponent(name)}`)
  await expect(listRow(page, "prospects", name)).toContainText("En cours")
  await page.goto(`/prospects?filtre=archived&q=${encodeURIComponent(name)}`)
  await expect(page.getByText("Aucune personne ne correspond.")).toBeVisible()
  await page.goto("/pipeline")
  await expect(column(page, "Négociation").getByText(name)).toBeVisible()
})

test("le filtre « Archivés » des Clients montre le client archivé, et « Restaurer » le remet dans Clients", async ({
  page
}) => {
  const name = uniqueName("Élise")
  await page.goto("/clients")
  const id = await addPerson(page, { type: "Client existant", name })
  await openFiche(page, "clients", id)
  await archive(fiche(page, name))

  await page.goto(`/clients?q=${encodeURIComponent(name)}`)
  await expect(page.getByText("Aucune personne ne correspond.")).toBeVisible()
  await page.goto(`/clients?filtre=archived&q=${encodeURIComponent(name)}`)
  await expect(listRow(page, "clients", name)).toBeVisible()

  await openFiche(page, "clients", id)
  await restore(fiche(page, name))

  await page.goto(`/clients?q=${encodeURIComponent(name)}`)
  await expect(listRow(page, "clients", name)).toContainText("Client existant")
})

test("les signatures et refus d'une personne archivée comptent toujours au tableau de bord", async ({
  page
}) => {
  const rate = page.getByText(/^\d+ signés?, \d+ refus$/)
  const signedName = uniqueName("Camille")
  const refusedName = uniqueName("Julien")
  await page.goto("/prospects")
  const signedId = await addPerson(page, { name: signedName })
  await openFiche(page, "prospects", signedId)
  await saveStage(fiche(page, signedName), "Signé")
  await page.goto("/prospects")
  const refusedId = await addPerson(page, { name: refusedName })
  await openFiche(page, "prospects", refusedId)
  const refusedPanel = fiche(page, refusedName)
  await expect(async () => {
    await refusedPanel.getByRole("button", { name: "Pas intéressé" }).click()
    await expect(
      refusedPanel.getByRole("button", { name: "Confirmer" })
    ).toBeVisible({ timeout: 1_000 })
  }).toPass()
  await refusedPanel.getByRole("button", { name: "Prix", exact: true }).click()
  await refusedPanel.getByRole("button", { name: "Confirmer" }).click()
  await expect(refusedPanel).toContainText("Motif : Prix")

  await page.goto("/tableau-de-bord")
  const before = await rate.textContent()
  expect(before).toMatch(/[1-9]\d* signés?, [1-9]\d* refus/)

  await openFiche(page, "clients", signedId)
  await archive(fiche(page, signedName))
  await openFiche(page, "prospects", refusedId)
  await archive(fiche(page, refusedName))

  await page.goto("/tableau-de-bord")
  await expect(rate).toHaveText(before ?? "")
})

for (const [device, width, height] of [
  ["téléphone", 375, 812],
  ["tablette", 768, 1024],
  ["ordinateur", 1280, 800]
] as const) {
  test(`sur ${device}, le filtre « Archivés » et la fiche archivée tiennent sans défilement horizontal`, async ({
    page
  }) => {
    const name = uniqueName("Lucie")
    await page.goto("/prospects")
    const id = await addPerson(page, { name })
    await openFiche(page, "prospects", id)
    await archive(fiche(page, name))
    await page.setViewportSize({ width, height })

    const fitsWidth = () =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth
      )

    await page.goto(`/prospects?filtre=archived&q=${encodeURIComponent(name)}`)
    await expect(
      page.getByText(name).filter({ visible: true }).first()
    ).toBeVisible()
    expect(await fitsWidth()).toBe(true)

    await openFiche(page, "prospects", id)
    await expect(
      page.getByRole("button", { name: "Restaurer" }).filter({ visible: true })
    ).toBeVisible()
    expect(await fitsWidth()).toBe(true)
  })
}
