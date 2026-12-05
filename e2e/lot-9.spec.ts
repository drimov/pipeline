import { expect, test, type Locator, type Page } from "@playwright/test"

import { moveBack } from "./move-back"

let sequence = 0

function uniqueName(firstName: string) {
  sequence += 1
  return `${firstName} Jour-${Date.now().toString(36)}${sequence}`
}

// A run that crossed local midnight once saw "today" change between two steps:
// no test starts in the last two minutes of the day.
test.beforeEach(async ({ page }, testInfo) => {
  const now = new Date()
  const midnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1
  )
  const left = midnight.getTime() - now.getTime()
  if (left > 120_000) return
  testInfo.setTimeout(testInfo.timeout + left + 1_000)
  await page.waitForTimeout(left + 1_000)
})

async function hideDevtools(page: Page) {
  // The dev-only TanStack devtools trigger covers buttons at some widths.
  await page.addStyleTag({
    content: '[data-testid="tanstack_devtools"] { display: none }'
  })
}

async function addDueToday(page: Page, name: string) {
  await page.goto("/")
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
  await dialog.getByLabel("Première relance").click()
  await page.getByRole("option", { name: "Aujourd’hui" }).click()
  await dialog.getByRole("button", { name: /^Ajouter/ }).click()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(/personne=/)
  return new URL(page.url()).searchParams.get("personne") ?? ""
}

async function openToday(page: Page) {
  await page.goto("/")
  await hideDevtools(page)
}

const todayRow = (page: Page, name: string) =>
  page
    .getByRole("region", { name: "Qui appeler aujourd’hui" })
    .getByRole("listitem", { name })

const group = (page: Page, label: "En retard" | "Aujourd’hui") =>
  page.getByRole("region", { name: new RegExp(`^${label} ·`) })

async function act(row: Locator, action: string, expected: Locator) {
  // A click landing before hydration is ignored: retry until it shows.
  await expect(async () => {
    const button = row.getByRole("button", { name: action, exact: true })
    if (await button.count()) await button.click()
    await expect(expected).toBeVisible({ timeout: 1_000 })
  }).toPass()
}

const opacity = (row: Locator) =>
  row.evaluate((element) => Number(getComputedStyle(element).opacity))

const history = (panel: Locator) =>
  panel.getByRole("region", { name: "Historique" }).getByRole("listitem")

async function openFiche(page: Page, id: string) {
  await page.goto(`/prospects?personne=${id}`)
  await hideDevtools(page)
}

test("les relances en retard viennent avant celles du jour", async ({
  page
}) => {
  const late = uniqueName("Margaux")
  const due = uniqueName("Thomas")
  await moveBack(await addDueToday(page, late), 2)
  await addDueToday(page, due)

  await openToday(page)

  await expect(group(page, "En retard").getByText(late)).toBeVisible()
  await expect(todayRow(page, late)).toContainText("il y a 2 j")
  await expect(group(page, "Aujourd’hui").getByText(due)).toBeVisible()
  const overdueTop = (await group(page, "En retard").boundingBox())?.y ?? 0
  const todayTop =
    (await group(page, "Aujourd’hui").boundingBox())?.y ?? Number.NaN
  expect(overdueTop).toBeLessThan(todayTop)
})

test("« Fait » grise la ligne, note l’appel et retire « Demain » ; l’annuler le rend possible", async ({
  page
}) => {
  const name = uniqueName("Hugo")
  const id = await addDueToday(page, name)
  await openToday(page)
  const row = todayRow(page, name)
  expect(await opacity(row)).toBe(1)

  await act(row, "Fait", row.getByRole("button", { name: "Fait ✓" }))
  await expect(row.getByRole("button", { name: "Demain" })).toHaveCount(0)
  await page.reload()
  await expect(row.getByRole("button", { name: "Fait ✓" })).toBeVisible()
  await expect(row.getByRole("button", { name: "Demain" })).toHaveCount(0)
  expect(await opacity(row)).toBeLessThan(1)

  await openFiche(page, id)
  const panel = page.getByRole("complementary", { name })
  await expect(history(panel).first()).toHaveText(
    /Appel passé · relance clôturée/
  )

  await openToday(page)
  await act(row, "Fait ✓", row.getByRole("button", { name: "Demain" }))
  await expect(
    row.getByRole("button", { name: "Fait", exact: true })
  ).toBeVisible()
  expect(await opacity(row)).toBe(1)
  await openFiche(page, id)
  await expect(history(panel).first()).toHaveText(/Ajouté/)
  await expect(panel.getByText(/Appel passé/)).toHaveCount(0)
})

test("le lendemain de « Fait », la personne n’est plus dans Aujourd’hui sauf nouvelle relance", async ({
  page
}) => {
  const closed = uniqueName("Inès")
  const replanned = uniqueName("Paul")
  const closedId = await addDueToday(page, closed)
  const replannedId = await addDueToday(page, replanned)
  await openToday(page)
  for (const name of [closed, replanned]) {
    const row = todayRow(page, name)
    await act(row, "Fait", row.getByRole("button", { name: "Fait ✓" }))
  }

  await openFiche(page, replannedId)
  const panel = page.getByRole("complementary", { name: replanned })
  await expect(async () => {
    await panel.getByRole("button", { name: "Modifier la relance" }).click()
    await expect(panel.getByLabel("Motif")).toBeVisible({ timeout: 1_000 })
  }).toPass()
  await panel.getByLabel("Motif").fill("Envoyer le devis")
  await panel.getByRole("button", { name: "Demain" }).click()
  await panel.getByRole("button", { name: "Enregistrer" }).click()
  await expect(panel.getByLabel("Motif")).toHaveCount(0)

  await moveBack(closedId, 1)
  await moveBack(replannedId, 1)
  await openToday(page)

  await expect(group(page, "Aujourd’hui").getByText(replanned)).toBeVisible()
  await expect(todayRow(page, replanned)).toContainText("Envoyer le devis")
  await expect(
    todayRow(page, replanned).getByRole("button", { name: "Demain" })
  ).toBeVisible()
  await expect(todayRow(page, closed)).toHaveCount(0)
})

test("« Demain » retire la ligne d’Aujourd’hui, même après rechargement", async ({
  page
}) => {
  const name = uniqueName("Léa")
  const id = await addDueToday(page, name)
  await openToday(page)
  const row = todayRow(page, name)

  await act(row, "Demain", page.getByText(`${name} reporté à demain`))
  await expect(row).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
  await expect(row).toHaveCount(0)

  await openFiche(page, id)
  await expect(
    page
      .getByRole("complementary", { name })
      .getByRole("region", { name: "Prochaine action" })
  ).toContainText("demain")
})

test("Aujourd’hui affiche le jour local", async ({ page }) => {
  const label = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long"
  })

  await openToday(page)

  await expect(
    page.getByText(label.charAt(0).toUpperCase() + label.slice(1), {
      exact: true
    })
  ).toBeVisible()
})

for (const [device, width, height] of [
  ["téléphone", 375, 812],
  ["tablette", 768, 1024],
  ["ordinateur", 1280, 800]
] as const) {
  test(`sur ${device}, Aujourd’hui avec une ligne faite tient sans défilement horizontal`, async ({
    page
  }) => {
    const name = uniqueName("Noé")
    await addDueToday(page, name)
    await openToday(page)
    const row = todayRow(page, name)
    await act(row, "Fait", row.getByRole("button", { name: "Fait ✓" }))

    await page.setViewportSize({ width, height })
    await openToday(page)

    await expect(row.getByRole("button", { name: "Fait ✓" })).toBeVisible()
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth
      )
    ).toBe(true)
  })
}
