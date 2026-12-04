import { expect, test, type Locator, type Page } from "@playwright/test"

type NewPerson = {
  name: string
  source?: string
  followUpOn?: string
}

let sequence = 0

function uniqueName(firstName: string) {
  sequence += 1
  return `${firstName} Bord-${Date.now().toString(36)}${sequence}`
}

function localDay(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const today = new Date()
const yesterday = localDay(
  new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1, 12)
)

async function hideDevtools(page: Page) {
  // The dev-only TanStack devtools trigger covers buttons at some widths.
  await page.addStyleTag({
    content: '[data-testid="tanstack_devtools"] { display: none }'
  })
}

async function addProspect(page: Page, person: NewPerson) {
  await page.goto("/prospects")
  await hideDevtools(page)
  const dialog = page.getByRole("dialog", { name: "Nouvelle personne" })
  // A click landing before hydration is ignored: retry until the dialog opens.
  await expect(async () => {
    await page.getByRole("button", { name: "Nouvelle personne" }).click()
    await expect(dialog).toBeVisible({ timeout: 1_000 })
  }).toPass()
  const [firstName = "", lastName = ""] = person.name.split(" ")
  await dialog.getByLabel("Prénom", { exact: true }).fill(firstName)
  await dialog.getByLabel("Nom", { exact: true }).fill(lastName)
  await dialog.getByLabel("Téléphone", { exact: true }).fill("06 10 20 30 40")
  if (person.followUpOn) {
    await dialog.getByLabel("Première relance").click()
    await page.getByRole("option", { name: "Choisir une date…" }).click()
    await dialog.getByLabel("Date", { exact: true }).fill(person.followUpOn)
  }
  if (person.source) {
    await dialog.getByLabel("D’où vient la personne ?").click()
    await page.getByRole("option", { name: person.source }).click()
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

async function notInterested(panel: Locator, reason: string) {
  // A click landing before hydration is ignored: retry until the reasons show.
  await expect(async () => {
    await panel.getByRole("button", { name: "Pas intéressé" }).click()
    await expect(panel.getByRole("button", { name: "Confirmer" })).toBeVisible({
      timeout: 1_000
    })
  }).toPass()
  await panel.getByRole("button", { name: reason, exact: true }).click()
  await panel.getByRole("button", { name: "Confirmer" }).click()
  await expect(panel.getByRole("button", { name: "Confirmer" })).toHaveCount(0)
}

const digits = (text: string | null | undefined) =>
  Number(text?.replace(/\D/g, "") || "0")

async function backToDashboard(page: Page, view?: "Ce qui marche") {
  await page
    .getByRole("link", { name: "Tableau de bord" })
    .filter({ visible: true })
    .first()
    .click()
  await expect(page).toHaveURL(/\/tableau-de-bord/)
  if (view) await showView(page, view)
}

async function showView(page: Page, view: string) {
  await hideDevtools(page)
  // A click landing before hydration is ignored: retry until the view shows.
  await expect(async () => {
    await page.getByRole("button", { name: view }).click()
    await expect(page.getByRole("button", { name: view })).toHaveAttribute(
      "aria-pressed",
      "true",
      { timeout: 1_000 }
    )
  }).toPass()
}

const tile = (page: Page, label: string | RegExp) =>
  page.getByText(label, { exact: true }).locator("..")

async function monthFigures(page: Page) {
  await expect(page.getByText("Signé ce mois-ci")).toBeVisible()
  const part = (label: string | RegExp, index: number) =>
    tile(page, label).locator("span").nth(index).textContent()
  const rate = (await part(/^Taux de signature \d{4}$/, 2)) ?? ""
  const [, signed = "0", refused = "0"] =
    /^(\d+) signés?, (\d+) refus$/.exec(rate) ?? []
  return {
    signed: digits(await part("Signé ce mois-ci", 1)),
    signedCount: digits(await part("Signé ce mois-ci", 2)),
    atStake: digits(await part("En jeu", 1)),
    overdue: digits(await part("Relances en retard", 1)),
    rate: (await part(/^Taux de signature \d{4}$/, 1)) ?? "",
    rateSigned: Number(signed),
    rateRefused: Number(refused)
  }
}

const panelOf = (page: Page, title: string) =>
  page.locator("section", {
    has: page.getByRole("heading", { name: title })
  })

async function sourceFigures(page: Page, source: string) {
  const line = panelOf(page, "Chiffre signé par source")
    .getByRole("listitem")
    .filter({ hasText: new RegExp(`^${source} : `) })
  await expect(page.getByText("Chiffre signé par source")).toBeVisible()
  if ((await line.count()) === 0) return { amount: 0, signed: 0, responses: 0 }
  const [, amount, signed = "0", responses = "0"] =
    /^\S+ : (.+) signés, (\d+) signatures? sur (\d+) réponses?/.exec(
      (await line.textContent()) ?? ""
    ) ?? []
  return {
    amount: digits(amount),
    signed: Number(signed),
    responses: Number(responses)
  }
}

async function refusalsFor(page: Page, reason: string) {
  const line = panelOf(page, "Pourquoi ça ne signe pas")
    .getByRole("listitem")
    .filter({ hasText: new RegExp(`^${reason} : `) })
  if ((await line.count()) === 0) return 0
  return digits(await line.textContent())
}

const expectedRate = (signed: number, refused: number) =>
  `${Math.round((signed / (signed + refused)) * 100)} %`

test("« Le mois » montre le signé du mois, le montant en jeu, les relances en retard et le taux de signature, qui changent après une signature", async ({
  page
}) => {
  await page.goto("/tableau-de-bord")
  const before = await monthFigures(page)
  const name = uniqueName("Margaux")
  const id = await addProspect(page, { name, followUpOn: yesterday })
  await openFiche(page, "prospects", id)
  await saveStage(fiche(page, name), "Négociation", "2000")

  await backToDashboard(page)
  const atStake = await monthFigures(page)
  expect(atStake.atStake - before.atStake).toBe(2000)
  expect(atStake.overdue - before.overdue).toBe(1)

  await openFiche(page, "prospects", id)
  await saveStage(fiche(page, name), "Signé")
  await backToDashboard(page)
  const after = await monthFigures(page)
  expect(after.signed - before.signed).toBe(2000)
  expect(after.signedCount - before.signedCount).toBe(1)
  expect(after.atStake).toBe(before.atStake)
  expect(after.rateSigned - before.rateSigned).toBe(1)
  expect(after.rateRefused).toBe(before.rateRefused)
  expect(after.rate).toBe(expectedRate(after.rateSigned, after.rateRefused))
})

test("« Ce qui marche » montre le montant signé et le taux par source, puis les refus par motif, qui changent après un refus", async ({
  page
}) => {
  await page.goto("/tableau-de-bord?vue=sources")
  const before = await sourceFigures(page, "Salon")
  const competitorBefore = await refusalsFor(page, "Concurrent")
  const signedName = uniqueName("Hugo")
  const signedId = await addProspect(page, {
    name: signedName,
    source: "Salon"
  })
  await openFiche(page, "prospects", signedId)
  await saveStage(fiche(page, signedName), "Signé", "1500")
  const refusedName = uniqueName("Nadia")
  const refusedId = await addProspect(page, {
    name: refusedName,
    source: "Salon"
  })
  await openFiche(page, "prospects", refusedId)
  await notInterested(fiche(page, refusedName), "Concurrent")

  await backToDashboard(page, "Ce qui marche")
  const after = await sourceFigures(page, "Salon")
  expect(after.amount - before.amount).toBe(1500)
  expect(after.signed - before.signed).toBe(1)
  expect(after.responses - before.responses).toBe(2)
  await expect(
    panelOf(page, "Chiffre signé par source")
      .getByRole("listitem")
      .filter({ hasText: /^Salon : / })
  ).toContainText(
    `(${expectedRate(after.signed, after.responses - after.signed)})`
  )
  expect(await refusalsFor(page, "Concurrent")).toBe(competitorBefore + 1)

  await showView(page, "Le mois")
  const month = await monthFigures(page)
  expect(month.rate).toBe(expectedRate(month.rateSigned, month.rateRefused))
})

test("« L’année » montre le total, le montant par mois, la moyenne, le meilleur mois et les mois sans signature", async ({
  page
}) => {
  const name = uniqueName("Camille")
  const id = await addProspect(page, { name })
  await openFiche(page, "prospects", id)
  await saveStage(fiche(page, name), "Signé", "900")

  await page.goto("/tableau-de-bord")
  await showView(page, "L’année")
  await expect(page).toHaveURL(/vue=year/)
  const total = digits(
    await page
      .getByRole("region", { name: "Chiffre d’affaires signé" })
      .locator("p")
      .first()
      .locator("span")
      .first()
      .textContent()
  )
  const chartLabel =
    (await page
      .locator("p", { hasText: /^Chiffre signé par mois en/ })
      .textContent()) ?? ""
  const perMonth = (chartLabel.split(" : ")[1] ?? "")
    .split(", ")
    .map((month) => digits(month.replace(/^\S+\s/, "")))
  const elapsed = perMonth.slice(0, today.getMonth() + 1)
  expect(perMonth).toHaveLength(12)
  expect(total).toBe(perMonth.reduce((sum, amount) => sum + amount, 0))
  expect(perMonth[today.getMonth()]).toBeGreaterThanOrEqual(900)
  await expect(
    tile(page, "Moyenne par mois").locator("span").nth(1)
  ).toHaveText(
    new RegExp(
      `^${new Intl.NumberFormat("fr-FR")
        .format(Math.round(total / elapsed.length))
        .replace(/\s/g, "\\s")}\\s€$`
    )
  )
  await expect(tile(page, "Meilleur mois").locator("span").nth(2)).toHaveText(
    new RegExp(
      `^${new Intl.NumberFormat("fr-FR")
        .format(Math.max(...elapsed))
        .replace(/\s/g, "\\s")}\\s€$`
    )
  )
  await expect(
    tile(page, "Mois sans signature").locator("span").nth(1)
  ).toHaveText(String(elapsed.filter((amount) => amount === 0).length))

  await page.reload()
  await expect(page.getByRole("button", { name: "L’année" })).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(tile(page, "Mois sans signature")).toBeVisible()
})

for (const [device, width, height] of [
  ["téléphone", 375, 812],
  ["tablette", 768, 1024],
  ["ordinateur", 1280, 800]
] as const) {
  test(`sur ${device}, les trois onglets du tableau de bord tiennent sans défilement horizontal`, async ({
    page
  }) => {
    await page.setViewportSize({ width, height })
    for (const [view, landmark] of [
      ["month", "Signé ce mois-ci"],
      ["sources", "Chiffre signé par source"],
      ["year", "Mois sans signature"]
    ] as const) {
      await page.goto(`/tableau-de-bord?vue=${view}`)
      await expect(page.getByText(landmark, { exact: true })).toBeVisible()
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth
        )
      ).toBe(true)
    }
  })
}
