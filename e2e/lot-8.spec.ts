import { expect, test, type Locator, type Page } from "@playwright/test"

type NewPerson = {
  type?: "Prospect" | "Client existant"
  name: string
}

let sequence = 0

function uniqueName(firstName: string) {
  sequence += 1
  return `${firstName} Relance-${Date.now().toString(36)}${sequence}`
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
  await dialog.getByRole("button", { name: /^Ajouter/ }).click()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(/personne=/)
  return new URL(page.url()).searchParams.get("personne") ?? ""
}

const fiche = (page: Page, name: string) =>
  page.getByRole("complementary", { name })

const nextAction = (panel: Locator) =>
  panel.getByRole("region", { name: "Prochaine action" })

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

async function openPlanning(panel: Locator, button: Locator) {
  // A click landing before hydration is ignored: retry until the form shows.
  await expect(async () => {
    await button.click()
    await expect(panel.getByLabel("Motif")).toBeVisible({ timeout: 1_000 })
  }).toPass()
}

async function planTomorrow(panel: Locator, reason: string, time?: string) {
  await openPlanning(
    panel,
    panel.getByRole("button", { name: "+ Planifier une relance" })
  )
  await panel.getByLabel("Motif").fill(reason)
  await panel.getByRole("button", { name: "Demain" }).click()
  if (time) await panel.getByLabel("Heure (facultatif)").fill(time)
  await panel.getByRole("button", { name: "Enregistrer" }).click()
  await expect(panel.getByLabel("Motif")).toHaveCount(0)
}

const listRow = (page: Page, list: "Prospects" | "Clients", name: string) =>
  page
    .getByRole("region", { name: list, exact: true })
    .getByRole("row", { name: new RegExp(name) })

test("une relance planifiée pour demain apparaît dans la fiche et dans les listes", async ({
  page
}) => {
  const prospect = uniqueName("Inès")
  const client = uniqueName("Hugo")
  await page.goto("/prospects")
  const prospectId = await addPerson(page, { name: prospect })
  await page.goto("/clients")
  const clientId = await addPerson(page, {
    type: "Client existant",
    name: client
  })

  await openFiche(page, "prospects", prospectId)
  const prospectPanel = fiche(page, prospect)
  await planTomorrow(prospectPanel, "Envoyer le devis")
  await expect(nextAction(prospectPanel)).toContainText("Envoyer le devis")
  await expect(nextAction(prospectPanel)).toContainText("demain")
  await expect(listRow(page, "Prospects", prospect)).toContainText(
    "Envoyer le devis · demain"
  )

  await openFiche(page, "clients", clientId)
  await planTomorrow(fiche(page, client), "Prendre des nouvelles")
  await expect(listRow(page, "Clients", client)).toContainText(
    "Prendre des nouvelles · demain"
  )

  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
  await expect(page.getByText(prospect)).toHaveCount(0)
})

test("« Modifier » sur la prochaine action préremplit motif, date et heure", async ({
  page
}) => {
  const name = uniqueName("Paul")
  await page.goto("/prospects")
  const id = await addPerson(page, { name })
  await openFiche(page, "prospects", id)
  const panel = fiche(page, name)
  await planTomorrow(panel, "Valider le devis", "14:30")

  await openFiche(page, "prospects", id)
  await openPlanning(
    panel,
    nextAction(panel).getByRole("button", { name: "Modifier" })
  )
  await expect(panel.getByLabel("Motif")).toHaveValue("Valider le devis")
  await expect(panel.getByRole("button", { name: "Demain" })).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  const date = await panel.getByLabel("Ou une date").inputValue()
  expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  await expect(panel.getByLabel("Heure (facultatif)")).toHaveValue("14:30")

  await panel.getByLabel("Heure (facultatif)").fill("16:00")
  await panel.getByRole("button", { name: "Enregistrer" }).click()
  await expect(panel.getByLabel("Motif")).toHaveCount(0)
  await expect(nextAction(panel)).toContainText("Valider le devis")
  await expect(nextAction(panel)).toContainText("demain à 16:00")
})

test("un compte rendu enregistré apparaît en tête de l'historique", async ({
  page
}) => {
  const name = uniqueName("Sarah")
  await page.goto("/prospects")
  const id = await addPerson(page, { name })
  await openFiche(page, "prospects", id)
  const panel = fiche(page, name)

  // A click landing before hydration is ignored: retry until the choice shows.
  await expect(async () => {
    await panel
      .getByRole("list", { name: "Étape" })
      .getByRole("button", { name: "En discussion", exact: true })
      .click()
    await expect(panel.getByText(/validée avec Enregistrer/)).toBeVisible({
      timeout: 1_000
    })
  }).toPass()
  await panel
    .getByLabel("Compte rendu de l’appel")
    .fill("Intéressée, devis à envoyer")
  await panel.getByRole("button", { name: "Enregistrer" }).click()
  await expect(panel.getByText(/validée avec Enregistrer/)).toHaveCount(0)

  await expect(history(panel).first()).toHaveText(/Intéressée, devis à envoyer/)
  await page.reload()
  await expect(history(panel).first()).toHaveText(/Intéressée, devis à envoyer/)
  await expect(history(panel).nth(1)).toHaveText(/Passé en En discussion/)
  await expect(panel.getByLabel("Compte rendu de l’appel")).toHaveValue("")
})

test("une relance planifiée est conservée après rechargement", async ({
  page
}) => {
  const name = uniqueName("Noé")
  await page.goto("/prospects")
  const id = await addPerson(page, { name })
  await openFiche(page, "prospects", id)
  await planTomorrow(fiche(page, name), "Rappeler pour le devis", "09:15")

  await page.reload()
  const panel = fiche(page, name)
  await expect(nextAction(panel)).toContainText("Rappeler pour le devis")
  await expect(nextAction(panel)).toContainText("demain à 09:15")
  await expect(listRow(page, "Prospects", name)).toContainText(
    "Rappeler pour le devis · demain à 09:15"
  )
})

for (const [device, width, height] of [
  ["téléphone", 375, 812],
  ["tablette", 768, 1024],
  ["ordinateur", 1280, 800]
] as const) {
  test(`sur ${device}, la planification dans la fiche et la relance dans Prospects tiennent sans défilement horizontal`, async ({
    page
  }) => {
    const name = uniqueName("Léon")
    await page.goto("/prospects")
    const id = await addPerson(page, { name })
    await openFiche(page, "prospects", id)
    await planTomorrow(fiche(page, name), "Envoyer le devis")
    await page.setViewportSize({ width, height })

    const fitsWidth = () =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth
      )

    await page.goto(`/prospects?q=${encodeURIComponent(name)}`)
    await expect(
      page.getByText("Envoyer le devis · demain").filter({ visible: true })
    ).toBeVisible()
    expect(await fitsWidth()).toBe(true)

    await openFiche(page, "prospects", id)
    const panel = page.getByRole(width >= 1024 ? "complementary" : "dialog")
    await openPlanning(
      panel,
      panel.getByRole("button", { name: "Modifier la relance" })
    )
    await expect(panel.getByLabel("Motif")).toHaveValue("Envoyer le devis")
    expect(await fitsWidth()).toBe(true)
  })
}
