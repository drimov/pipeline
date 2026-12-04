import { expect, test, type Locator, type Page } from "@playwright/test"

type NewPerson = {
  type?: "Prospect" | "Client existant"
  name: string
  followUp?: "Aujourd’hui"
}

let sequence = 0

function uniqueName(firstName: string) {
  sequence += 1
  return `${firstName} Refus-${Date.now().toString(36)}${sequence}`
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
  await dialog.getByLabel("Téléphone", { exact: true }).fill("06 10 20 30 40")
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

async function openFiche(
  page: Page,
  list: "prospects" | "clients",
  id: string
) {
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

async function startDrop(panel: Locator, action: string) {
  // A click landing before hydration is ignored: retry until the reasons show.
  await expect(async () => {
    await panel.getByRole("button", { name: action }).click()
    await expect(panel.getByRole("button", { name: "Confirmer" })).toBeVisible({
      timeout: 1_000
    })
  }).toPass()
}

async function drop(panel: Locator, action: string, reason: string) {
  await startDrop(panel, action)
  await panel.getByRole("button", { name: reason, exact: true }).click()
  await panel.getByRole("button", { name: "Confirmer" }).click()
  await expect(panel.getByRole("button", { name: "Confirmer" })).toHaveCount(0)
}

const prospectRow = (page: Page, name: string) =>
  page
    .getByRole("region", { name: "Prospects", exact: true })
    .getByRole("row", { name: new RegExp(name) })

const todayRow = (page: Page, name: string) =>
  page
    .getByRole("region", { name: "Qui appeler aujourd’hui" })
    .getByRole("listitem", { name })

const pipelineCard = (page: Page, name: string) =>
  page.locator("[draggable]", { hasText: name })

test("« Pas intéressé » sans motif ne peut pas être confirmé", async ({
  page
}) => {
  const name = uniqueName("Julien")
  await page.goto("/prospects")
  const id = await addPerson(page, { name })

  await openFiche(page, "prospects", id)
  const panel = fiche(page, name)
  await startDrop(panel, "Pas intéressé")
  await expect(panel.getByText("Pourquoi pas intéressé ?")).toBeVisible()
  await expect(panel.getByRole("button", { name: "Confirmer" })).toBeDisabled()

  await page.reload()
  await expect(
    panel.getByRole("button", { name: "Pas intéressé" })
  ).toBeVisible()
  await expect(panel).not.toContainText("Motif :")
  await expect(prospectRow(page, name)).not.toContainText("Pas intéressé")
})

test("un prospect « Pas intéressé · Prix » porte ce badge dans Prospects et quitte le pipeline et Aujourd'hui", async ({
  page
}) => {
  const name = uniqueName("Margaux")
  await page.goto("/")
  const id = await addPerson(page, { name, followUp: "Aujourd’hui" })
  await expect(todayRow(page, name)).toBeVisible()
  await page.goto("/pipeline")
  await expect(pipelineCard(page, name)).toBeVisible()

  await openFiche(page, "prospects", id)
  await drop(fiche(page, name), "Pas intéressé", "Prix")

  await page.goto(`/prospects?q=${encodeURIComponent(name)}`)
  await expect(prospectRow(page, name)).toContainText("Pas intéressé · Prix")
  await page.goto(
    `/prospects?filtre=not-interested&q=${encodeURIComponent(name)}`
  )
  await expect(prospectRow(page, name)).toBeVisible()
  await page.goto("/pipeline")
  await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible()
  await expect(pipelineCard(page, name)).toHaveCount(0)
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
  await expect(todayRow(page, name)).toHaveCount(0)

  await openFiche(page, "prospects", id)
  const panel = fiche(page, name)
  await expect(panel).toContainText("Motif : Prix")
  await expect(history(panel).first()).toHaveText(/Pas intéressé · Prix/)
})

test("un client qui abandonne son projet le perd et reste client", async ({
  page
}) => {
  const name = uniqueName("Élise")
  await page.goto("/clients")
  const id = await addPerson(page, { type: "Client existant", name })
  await openFiche(page, "clients", id)
  await saveStage(fiche(page, name), "En discussion")
  await page.goto("/pipeline")
  await expect(pipelineCard(page, name)).toBeVisible()

  await openFiche(page, "clients", id)
  const panel = fiche(page, name)
  await expect(
    panel.getByRole("button", { name: "Pas intéressé" })
  ).toHaveCount(0)
  await drop(panel, "Projet abandonné", "Timing")

  await page.reload()
  await expect(panel.getByText("Client", { exact: true })).toBeVisible()
  await expect(stageButton(panel, "Pas de projet")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(history(panel).first()).toHaveText(/Projet abandonné · Timing/)
  await expect(
    page
      .getByRole("region", { name: "Clients", exact: true })
      .getByRole("row", { name: new RegExp(name) })
  ).toContainText("Pas de projet")
  await page.goto("/pipeline")
  await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible()
  await expect(pipelineCard(page, name)).toHaveCount(0)
})

test("un prospect pas intéressé revient dans le pipeline quand on choisit une étape et enregistre", async ({
  page
}) => {
  const name = uniqueName("Thomas")
  await page.goto("/prospects")
  const id = await addPerson(page, { name })
  await openFiche(page, "prospects", id)
  await drop(fiche(page, name), "Pas intéressé", "Sans réponse")

  await openFiche(page, "prospects", id)
  const panel = fiche(page, name)
  await expect(panel).toContainText("Choisis une étape ci-dessus")
  await saveStage(panel, "Négociation")

  await page.reload()
  await expect(panel).not.toContainText("Motif :")
  await expect(stageButton(panel, "Négociation")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(history(panel).first()).toHaveText(
    /Relancé, passé en Négociation/
  )
  await expect(prospectRow(page, name)).not.toContainText("Pas intéressé")
  await page.goto("/pipeline")
  await expect(
    page
      .getByRole("region", { name: "Négociation", exact: true })
      .locator("[draggable]", { hasText: name })
  ).toBeVisible()
})

test("un projet signé ne propose ni « Pas intéressé » ni « Projet abandonné »", async ({
  page
}) => {
  const name = uniqueName("Camille")
  await page.goto("/prospects")
  const id = await addPerson(page, { name })
  await openFiche(page, "prospects", id)
  const panel = fiche(page, name)
  await expect(
    panel.getByRole("button", { name: "Pas intéressé" })
  ).toBeVisible()
  await saveStage(panel, "Signé")

  await openFiche(page, "clients", id)
  await expect(
    panel.getByRole("button", { name: "Projet terminé" })
  ).toBeVisible()
  await expect(
    panel.getByRole("button", { name: "Pas intéressé" })
  ).toHaveCount(0)
  await expect(
    panel.getByRole("button", { name: "Projet abandonné" })
  ).toHaveCount(0)
})

for (const [device, width, height] of [
  ["téléphone", 375, 812],
  ["tablette", 768, 1024],
  ["ordinateur", 1280, 800]
] as const) {
  test(`sur ${device}, Prospects avec le badge et la fiche pas intéressé tiennent sans défilement horizontal`, async ({
    page
  }) => {
    const name = uniqueName("Lucie")
    await page.goto("/prospects")
    const id = await addPerson(page, { name })
    await openFiche(page, "prospects", id)
    await drop(fiche(page, name), "Pas intéressé", "Concurrent")
    await page.setViewportSize({ width, height })

    const fitsWidth = () =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth
      )

    await page.goto(`/prospects?q=${encodeURIComponent(name)}`)
    await expect(
      page.getByText("Pas intéressé · Concurrent").filter({ visible: true })
    ).toBeVisible()
    expect(await fitsWidth()).toBe(true)

    await openFiche(page, "prospects", id)
    await expect(page.getByText("Motif : Concurrent")).toBeVisible()
    expect(await fitsWidth()).toBe(true)
  })
}
