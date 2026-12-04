import { expect, test, type Locator, type Page } from "@playwright/test"

let sequence = 0

function uniqueName(firstName: string) {
  sequence += 1
  return `${firstName} Signe-${Date.now().toString(36)}${sequence}`
}

function localDay(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const today = new Date()
const currentMonth = today.getMonth()
const otherMonth = currentMonth === 0 ? 1 : currentMonth - 1
const otherMonthDate = localDay(
  new Date(today.getFullYear(), otherMonth, 15, 12)
)
const monthNames = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc."
]

async function hideDevtools(page: Page) {
  // The dev-only TanStack devtools trigger covers buttons at some widths.
  await page.addStyleTag({
    content: '[data-testid="tanstack_devtools"] { display: none }'
  })
}

async function addProspect(
  page: Page,
  name: string,
  followUp?: "Aujourd’hui" | "Demain"
) {
  await hideDevtools(page)
  const dialog = page.getByRole("dialog", { name: "Nouvelle personne" })
  // A click landing before hydration is ignored: retry until the dialog opens.
  await expect(async () => {
    await page.getByRole("button", { name: "Nouvelle personne" }).click()
    await expect(dialog).toBeVisible({ timeout: 1_000 })
  }).toPass()
  const [firstName = "", lastName = ""] = name.split(" ")
  await dialog.getByLabel("Prénom", { exact: true }).fill(firstName)
  await dialog.getByLabel("Nom", { exact: true }).fill(lastName)
  await dialog.getByLabel("Téléphone", { exact: true }).fill("06 10 20 30 40")
  if (followUp) {
    await dialog.getByLabel("Première relance").click()
    await page.getByRole("option", { name: followUp }).click()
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

async function saveStage(panel: Locator, stage: string, amount?: string) {
  // A click landing before hydration is ignored: retry until the choice shows.
  await expect(async () => {
    await stageButton(panel, stage).click()
    await expect(panel.getByText(/validée avec Enregistrer/)).toBeVisible({
      timeout: 1_000
    })
  }).toPass()
  if (amount) await panel.getByLabel("Montant estimé du projet").fill(amount)
  await panel.getByRole("button", { name: "Enregistrer" }).click()
  await expect(panel.getByText(/validée avec Enregistrer/)).toHaveCount(0)
}

async function sign(page: Page, id: string, name: string, amount: string) {
  await openFiche(page, "prospects", id)
  const panel = fiche(page, name)
  await saveStage(panel, "Signé", amount)
  await expect(panel.getByLabel("Date de signature")).toBeVisible()
  return panel
}

const digits = (text: string | null) => Number(text?.replace(/\D/g, "") || "0")

async function signedPerMonth(page: Page) {
  await page.goto("/tableau-de-bord?vue=year")
  const label = await page
    .locator("p", { hasText: /^Chiffre signé par mois en/ })
    .textContent()
  return (label?.split(" : ")[1] ?? "")
    .split(", ")
    .map((month) => digits(month.replace(/^\S+\s/, "")))
}

async function yearTotals(page: Page) {
  await page.goto("/tableau-de-bord?vue=year")
  const total = page.getByRole("region", { name: "Chiffre d’affaires signé" })
  const count = page
    .getByText("Projets signés", { exact: true })
    .locator("..")
    .locator("span")
    .nth(1)
  return {
    total: digits(
      await total.locator("p").first().locator("span").first().textContent()
    ),
    count: digits(await count.textContent())
  }
}

test("passer un prospect en Signé en fait un client, garde son historique et sa relance, et enregistre une signature datée du jour", async ({
  page
}) => {
  const name = uniqueName("Camille")
  const before = await signedPerMonth(page)
  const id = await addProspect(page, name, "Demain")

  const panel = await sign(page, id, name, "3100")

  await expect(panel.getByText("Client", { exact: true })).toBeVisible()
  await expect(panel).toContainText(
    `Client depuis ${monthNames[currentMonth]} ${today.getFullYear()}`
  )
  await expect(panel.getByLabel("Date de signature")).toHaveValue(
    localDay(today)
  )
  await expect(history(panel)).toContainText([
    "Signé, devient client",
    "Ajouté"
  ])
  await expect(panel.getByText("Premier appel")).toBeVisible()

  await openFiche(page, "clients", id)
  await expect(
    page
      .getByRole("region", { name: "Clients", exact: true })
      .getByRole("row", { name: new RegExp(name) })
  ).toBeVisible()
  const reloaded = fiche(page, name)
  await expect(stageButton(reloaded, "Signé")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(reloaded.getByLabel("Date de signature")).toHaveValue(
    localDay(today)
  )
  await expect(reloaded.getByText("Premier appel")).toBeVisible()

  const after = await signedPerMonth(page)
  expect((after[currentMonth] ?? 0) - (before[currentMonth] ?? 0)).toBe(3100)
})

test("changer la date de signature la fait compter dans le nouveau mois", async ({
  page
}) => {
  const name = uniqueName("Hugo")
  await page.goto("/prospects")
  const id = await addProspect(page, name)
  const panel = await sign(page, id, name, "1234")
  const before = await signedPerMonth(page)

  await openFiche(page, "clients", id)
  // Typing before hydration leaves React unaware of the new value: clear, then retype.
  await expect(async () => {
    await panel.getByLabel("Date de signature").fill("")
    await panel.getByLabel("Date de signature").fill(otherMonthDate)
    await expect(
      panel.getByRole("button", { name: "Changer la date" })
    ).toBeEnabled({ timeout: 1_000 })
  }).toPass()
  await panel.getByRole("button", { name: "Changer la date" }).click()
  await expect(page.getByText("Date de signature modifiée")).toBeVisible()

  await page.reload()
  await expect(panel.getByLabel("Date de signature")).toHaveValue(
    otherMonthDate
  )
  await expect(panel).toContainText(
    `Client depuis ${monthNames[otherMonth]} ${today.getFullYear()}`
  )
  const after = await signedPerMonth(page)
  expect((after[currentMonth] ?? 0) - (before[currentMonth] ?? 0)).toBe(-1234)
  expect((after[otherMonth] ?? 0) - (before[otherMonth] ?? 0)).toBe(1234)
})

test("Projet terminé retire le projet et note le montant dans l'historique", async ({
  page
}) => {
  const name = uniqueName("Lucie")
  await page.goto("/prospects")
  const id = await addProspect(page, name)
  const panel = await sign(page, id, name, "2500")

  await panel.getByRole("button", { name: "Projet terminé" }).click()
  await expect(history(panel).first()).toHaveText(/Projet terminé · 2\s500 €/)

  await openFiche(page, "clients", id)
  const reloaded = fiche(page, name)
  await expect(stageButton(reloaded, "Pas de projet")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(reloaded.getByLabel("Date de signature")).toHaveCount(0)
  await expect(reloaded.getByLabel("Montant estimé du projet")).toHaveCount(0)
  await expect(history(reloaded).first()).toHaveText(
    /Projet terminé · 2\s500 €/
  )

  await page.goto("/pipeline")
  await expect(
    page.getByRole("region", { name: "Signé", exact: true })
  ).not.toContainText(name)
})

test("après Projet terminé, un nouveau projet garde l'ancienne signature comptée", async ({
  page
}) => {
  const name = uniqueName("Élise")
  const before = await yearTotals(page)
  const id = await addProspect(page, name)
  const panel = await sign(page, id, name, "1700")
  await panel.getByRole("button", { name: "Projet terminé" }).click()
  await expect(history(panel).first()).toHaveText(/Projet terminé/)

  await openFiche(page, "clients", id)
  await saveStage(fiche(page, name), "En discussion", "300")
  const afterNewProject = await yearTotals(page)
  expect(afterNewProject.total - before.total).toBe(1700)
  expect(afterNewProject.count - before.count).toBe(1)

  await openFiche(page, "clients", id)
  await saveStage(fiche(page, name), "Signé")
  const afterSecondSignature = await yearTotals(page)
  expect(afterSecondSignature.total - before.total).toBe(2000)
  expect(afterSecondSignature.count - before.count).toBe(2)
})

for (const [device, width, height] of [
  ["téléphone", 375, 812],
  ["tablette", 768, 1024],
  ["ordinateur", 1280, 800]
] as const) {
  test(`sur ${device}, la fiche signée et Clients tiennent sans défilement horizontal`, async ({
    page
  }) => {
    const name = uniqueName("Paul")
    await page.goto("/prospects")
    const id = await addProspect(page, name)
    await sign(page, id, name, "900")
    await page.setViewportSize({ width, height })

    await openFiche(page, "clients", id)
    await expect(page.getByLabel("Date de signature")).toBeVisible()
    await expect(
      page.getByRole("button", { name: "Projet terminé" })
    ).toBeVisible()
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth
      )
    ).toBe(true)
  })
}
