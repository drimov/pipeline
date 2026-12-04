import { expect, test, type Locator, type Page } from "@playwright/test"

type NewPerson = {
  type?: "Prospect" | "Client existant"
  firstName: string
}

type Stage = "À contacter" | "En discussion" | "Négociation" | "Signé"

let sequence = 0

function uniqueName(firstName: string) {
  sequence += 1
  return `${firstName} Avance-${Date.now().toString(36)}${sequence}`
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
  const [firstName = "", lastName = ""] = person.firstName.split(" ")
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

const stageButton = (panel: Locator, stage: Stage | "Pas de projet") =>
  panel
    .getByRole("list", { name: "Étape" })
    .getByRole("button", { name: stage, exact: true })

async function openFiche(
  page: Page,
  list: "prospects" | "clients",
  id: string
) {
  await page.goto(`/${list}?personne=${id}`)
  await hideDevtools(page)
}

async function chooseStage(panel: Locator, stage: Stage | "Pas de projet") {
  // A click landing before hydration is ignored: retry until the choice shows.
  await expect(async () => {
    await stageButton(panel, stage).click()
    await expect(panel.getByText(/validée avec Enregistrer/)).toBeVisible({
      timeout: 1_000
    })
  }).toPass()
}

async function saveFiche(page: Page, panel: Locator) {
  await panel.getByRole("button", { name: "Enregistrer" }).click()
  await expect(page.getByText(/: enregistré$/).first()).toBeVisible()
  await expect(panel.getByText(/validée avec Enregistrer/)).toHaveCount(0)
}

async function setStage(
  page: Page,
  list: "prospects" | "clients",
  id: string,
  name: string,
  stage: Stage
) {
  await openFiche(page, list, id)
  const panel = fiche(page, name)
  await chooseStage(panel, stage)
  await saveFiche(page, panel)
}

async function openPipeline(page: Page, query = "") {
  await page.goto(`/pipeline${query}`)
  await hideDevtools(page)
}

const column = (page: Page, stage: Stage) =>
  page.getByRole("region", { name: stage, exact: true })

const card = (page: Page, stage: Stage, name: string) =>
  column(page, stage).locator("[draggable]", { hasText: name })

const numberIn = async (locator: Locator) =>
  Number((await locator.textContent())?.replace(/\D/g, "") || "0")

async function drag(page: Page, name: string, from: Stage, to: Stage) {
  // A drag starting before hydration is ignored: retry until the card moves.
  await expect(async () => {
    if ((await card(page, to, name).count()) === 0)
      await card(page, from, name).dragTo(column(page, to), { timeout: 2_000 })
    await expect(card(page, to, name)).toBeVisible({ timeout: 2_000 })
  }).toPass()
}

test("glisser une carte d'En discussion dans Négociation la déplace et l'historique note « Passé en Négociation »", async ({
  page
}) => {
  const name = uniqueName("Thomas")
  await page.goto("/prospects")
  const id = await addPerson(page, { firstName: name })
  await setStage(page, "prospects", id, name, "En discussion")

  await openPipeline(page)
  await expect(card(page, "En discussion", name)).toBeVisible()
  await drag(page, name, "En discussion", "Négociation")
  await expect(card(page, "En discussion", name)).toHaveCount(0)

  await page.reload()
  await expect(card(page, "Négociation", name)).toBeVisible()
  await expect(card(page, "En discussion", name)).toHaveCount(0)

  await openFiche(page, "prospects", id)
  await expect(
    fiche(page, name)
      .getByRole("region", { name: "Historique" })
      .getByRole("listitem")
      .first()
  ).toContainText("Passé en Négociation")
  await expect(stageButton(fiche(page, name), "Négociation")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
})

test("les flèches font avancer et reculer une carte", async ({ page }) => {
  const name = uniqueName("Julien")
  await page.goto("/pipeline")
  await addPerson(page, { firstName: name })

  await openPipeline(page)
  await expect(async () => {
    if ((await card(page, "En discussion", name).count()) === 0)
      await page
        .getByRole("button", { name: `Étape suivante pour ${name}` })
        .click({ timeout: 2_000 })
    await expect(card(page, "En discussion", name)).toBeVisible({
      timeout: 2_000
    })
  }).toPass()
  await expect(page.getByText(`${name} → En discussion`)).toBeVisible()

  await page
    .getByRole("button", { name: `Étape précédente pour ${name}` })
    .click()
  await expect(card(page, "À contacter", name)).toBeVisible()
  await page.reload()
  await expect(card(page, "À contacter", name)).toBeVisible()
  await expect(card(page, "En discussion", name)).toHaveCount(0)
})

test("une étape choisie dans la fiche ne change rien avant Enregistrer", async ({
  page
}) => {
  const name = uniqueName("Margaux")
  await page.goto("/prospects")
  const id = await addPerson(page, { firstName: name })

  await openFiche(page, "prospects", id)
  const panel = fiche(page, name)
  await chooseStage(panel, "Négociation")
  await expect(stageButton(panel, "Négociation")).toHaveAttribute(
    "aria-pressed",
    "true"
  )

  await page.reload()
  await expect(stageButton(panel, "À contacter")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(
    panel.getByRole("region", { name: "Historique" })
  ).not.toContainText("Passé en")
  await openPipeline(page)
  await expect(card(page, "À contacter", name)).toBeVisible()

  await setStage(page, "prospects", id, name, "Négociation")
  await page.reload()
  await expect(stageButton(panel, "Négociation")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(panel.getByRole("region", { name: "Historique" })).toContainText(
    "Passé en Négociation"
  )
  await openPipeline(page)
  await expect(card(page, "Négociation", name)).toBeVisible()
  await expect(card(page, "À contacter", name)).toHaveCount(0)
})

test("un client ne peut pas aller en « À contacter »", async ({ page }) => {
  const name = uniqueName("Élise")
  await page.goto("/clients")
  const id = await addPerson(page, { type: "Client existant", firstName: name })

  await openFiche(page, "clients", id)
  const panel = fiche(page, name)
  await expect(stageButton(panel, "Pas de projet")).toBeVisible()
  await expect(stageButton(panel, "À contacter")).toHaveCount(0)
  await setStage(page, "clients", id, name, "En discussion")

  await openPipeline(page)
  await expect(
    page.getByRole("button", { name: `Étape précédente pour ${name}` })
  ).toBeDisabled()
  await expect(async () => {
    await card(page, "En discussion", name).dragTo(
      column(page, "À contacter"),
      { timeout: 2_000 }
    )
    await expect(
      page.getByText("Un client ne repasse pas en « À contacter ».").first()
    ).toBeVisible({ timeout: 2_000 })
  }).toPass()

  await page.reload()
  await expect(card(page, "En discussion", name)).toBeVisible()
  await expect(card(page, "À contacter", name)).toHaveCount(0)
})

test("un montant enregistré apparaît sur la carte et dans le total de la colonne", async ({
  page
}) => {
  const name = uniqueName("Inès")
  await page.goto("/prospects")
  const id = await addPerson(page, { firstName: name })

  await openPipeline(page)
  const negotiation = column(page, "Négociation")
  const countBefore = await numberIn(negotiation.locator("[data-count]"))
  const totalBefore = await numberIn(negotiation.locator("[data-total]"))

  await openFiche(page, "prospects", id)
  const panel = fiche(page, name)
  await chooseStage(panel, "Négociation")
  await panel.getByLabel("Montant estimé du projet").fill("4800")
  await saveFiche(page, panel)

  await openPipeline(page)
  await expect(card(page, "Négociation", name)).toContainText(/4\s800\s€/)
  await expect(negotiation.locator("[data-count]")).toHaveText(
    String(countBefore + 1)
  )
  expect(await numberIn(negotiation.locator("[data-total]"))).toBe(
    totalBefore + 4800
  )
})

test("chaque colonne affiche son nombre et son total ; le tri le plus récent d'abord s'inverse et les filtres trient prospects et clients", async ({
  page
}) => {
  const older = uniqueName("Ancien")
  const newer = uniqueName("Récent")
  const client = uniqueName("Client")
  await page.goto("/pipeline")
  await addPerson(page, { firstName: older })
  await addPerson(page, { firstName: newer })
  const clientId = await addPerson(page, {
    type: "Client existant",
    firstName: client
  })
  await setStage(page, "clients", clientId, client, "En discussion")

  await openPipeline(page)
  for (const stage of [
    "À contacter",
    "En discussion",
    "Négociation",
    "Signé"
  ] as const)
    await expect(column(page, stage).locator("[data-count]")).toHaveText(
      String(await column(page, stage).locator("[draggable]").count())
    )

  const toContact = column(page, "À contacter").locator("[draggable]")
  const order = async () =>
    (await toContact.allTextContents()).flatMap((text) =>
      text.includes(newer) ? [newer] : text.includes(older) ? [older] : []
    )
  expect(await order()).toEqual([newer, older])

  await expect(async () => {
    await page.getByRole("button", { name: /^Tri : plus récents/ }).click()
    await expect(page).toHaveURL(/tri=oldest/, { timeout: 1_000 })
  }).toPass()
  await expect(
    page.getByRole("button", { name: /^Tri : plus anciens/ })
  ).toBeVisible()
  await expect.poll(order).toEqual([older, newer])

  await page.getByRole("button", { name: "Clients", exact: true }).click()
  await expect(page).toHaveURL(/filtre=client/)
  await expect(card(page, "En discussion", client)).toBeVisible()
  await expect(card(page, "À contacter", newer)).toHaveCount(0)

  await page.getByRole("button", { name: "Prospects", exact: true }).click()
  await expect(page).toHaveURL(/filtre=prospect/)
  await expect(card(page, "À contacter", newer)).toBeVisible()
  await expect(card(page, "En discussion", client)).toHaveCount(0)

  await page.getByRole("button", { name: "Tout", exact: true }).click()
  await expect(card(page, "En discussion", client)).toBeVisible()
  await expect(card(page, "À contacter", newer)).toBeVisible()
})

for (const [device, width, height] of [
  ["téléphone", 375, 812],
  ["tablette", 768, 1024],
  ["ordinateur", 1280, 800]
] as const) {
  test(`sur ${device}, le pipeline et la fiche tiennent sans défilement horizontal`, async ({
    page
  }) => {
    const name = uniqueName("Lucie")
    await page.goto("/prospects")
    const id = await addPerson(page, { firstName: name })
    await page.setViewportSize({ width, height })

    const fitsWidth = () =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth
      )

    await openPipeline(page)
    await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible()
    expect(await fitsWidth()).toBe(true)

    await openFiche(page, "prospects", id)
    await expect(page.getByRole("heading", { name })).toBeVisible()
    expect(await fitsWidth()).toBe(true)
  })
}
