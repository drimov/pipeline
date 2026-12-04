import { expect, test, type Page } from "@playwright/test"

type NewPerson = {
  type?: "Prospect" | "Client existant"
  firstName: string
  lastName: string
  company: string
  followUp?: "Demain" | "Choisir une date…"
  followUpDate?: string
}

let sequence = 0

function uniqueTag(label: string) {
  sequence += 1
  return `${label}-${Date.now().toString(36)}${sequence}`
}

function inDays(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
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
  await dialog.getByLabel("Prénom", { exact: true }).fill(person.firstName)
  await dialog.getByLabel("Nom", { exact: true }).fill(person.lastName)
  await dialog.getByLabel("Entreprise (facultatif)").fill(person.company)
  await dialog.getByLabel("Téléphone", { exact: true }).fill("06 10 20 30 40")
  if (person.followUp) {
    await dialog.getByLabel("Première relance").click()
    await page.getByRole("option", { name: person.followUp }).click()
  }
  if (person.followUpDate)
    await dialog.getByLabel("Date", { exact: true }).fill(person.followUpDate)
  await dialog.getByRole("button", { name: /^Ajouter/ }).click()
  await expect(dialog).toBeHidden()
}

const list = (page: Page, name: "Prospects" | "Clients") =>
  page.getByRole("region", { name, exact: true })

const rowNames = (page: Page, name: "Prospects" | "Clients") =>
  list(page, name).getByRole("row").locator("[data-name]")

const panel = (page: Page, name: string) =>
  page.getByRole("complementary", { name })

async function search(page: Page, name: "Prospects" | "Clients", text: string) {
  const input = list(page, name).getByLabel("Rechercher")
  // Typing before hydration never reaches the URL: retype until it does.
  await expect(async () => {
    await input.fill("")
    await input.fill(text)
    await expect(page).toHaveURL(new RegExp(`q=${encodeURIComponent(text)}`), {
      timeout: 1_500
    })
  }).toPass()
}

async function filter(
  page: Page,
  name: "Prospects" | "Clients",
  label: string
) {
  const button = list(page, name)
    .getByRole("group", { name: "Filtrer" })
    .getByRole("button", { name: label, exact: true })
  // A click landing before hydration is ignored: retry until the filter is on.
  await expect(async () => {
    await button.click()
    await expect(button).toHaveAttribute("aria-pressed", "true", {
      timeout: 1_000
    })
  }).toPass()
}

test("les prospects sont triés par relance la plus proche, puis par ordre alphabétique", async ({
  page
}) => {
  const company = uniqueTag("Tri")
  await page.goto("/prospects")
  await addPerson(page, { firstName: "Zoé", lastName: "Zeller", company })
  await addPerson(page, {
    firstName: "Marc",
    lastName: "Martin",
    company,
    followUp: "Choisir une date…",
    followUpDate: inDays(10)
  })
  await addPerson(page, { firstName: "Abel", lastName: "Arnaud", company })
  await addPerson(page, {
    firstName: "Yann",
    lastName: "Yvon",
    company,
    followUp: "Demain"
  })

  await page.goto(`/prospects?q=${company}`)

  await expect(rowNames(page, "Prospects")).toHaveText([
    "Yann Yvon",
    "Marc Martin",
    "Abel Arnaud",
    "Zoé Zeller"
  ])
})

test("une recherche ne garde que les personnes correspondantes", async ({
  page
}) => {
  const lastName = uniqueTag("Besson")
  const company = uniqueTag("Atelier")
  await page.goto("/prospects")
  await addPerson(page, { firstName: "Margaux", lastName, company })
  await addPerson(page, {
    firstName: "Hugo",
    lastName: uniqueTag("Faure"),
    company
  })

  await search(page, "Prospects", lastName.toLowerCase())
  await expect(rowNames(page, "Prospects")).toHaveText([`Margaux ${lastName}`])

  await search(page, "Prospects", company.toUpperCase())
  await expect(rowNames(page, "Prospects")).toHaveCount(2)

  await page.reload()
  await expect(rowNames(page, "Prospects")).toHaveCount(2)
})

test("les filtres de Prospects suivent l'état", async ({ page }) => {
  const company = uniqueTag("Filtre")
  await page.goto("/prospects")
  await addPerson(page, { firstName: "Inès", lastName: "Active", company })
  await addPerson(page, { firstName: "Rémi", lastName: "Refus", company })
  const refused = panel(page, "Rémi Refus")
  await refused.getByRole("button", { name: "Pas intéressé" }).click()
  await refused.getByRole("button", { name: "Timing" }).click()
  await refused.getByRole("button", { name: "Confirmer" }).click()
  await expect(refused).toContainText("Motif : Timing")

  await page.goto(`/prospects?q=${company}`)
  await expect(rowNames(page, "Prospects")).toHaveCount(2)
  await filter(page, "Prospects", "En cours")
  await expect(rowNames(page, "Prospects")).toHaveText(["Inès Active"])
  await filter(page, "Prospects", "Pas intéressés")
  await expect(rowNames(page, "Prospects")).toHaveText(["Rémi Refus"])
  await expect(
    list(page, "Prospects").getByRole("row", { name: /Rémi Refus/ })
  ).toContainText("Pas intéressé · Timing")
  await filter(page, "Prospects", "Tous")
  await expect(rowNames(page, "Prospects")).toHaveCount(2)
})

test("les filtres de Clients suivent le projet", async ({ page }) => {
  const company = uniqueTag("Projet")
  await page.goto("/clients")
  await addPerson(page, {
    type: "Client existant",
    firstName: "Sans",
    lastName: "Projet",
    company
  })
  await addPerson(page, {
    type: "Client existant",
    firstName: "Avec",
    lastName: "Projet",
    company
  })
  const client = panel(page, "Avec Projet")
  await client.getByRole("button", { name: "En discussion" }).click()
  await client.getByRole("button", { name: "Enregistrer" }).click()
  await expect(
    list(page, "Clients").getByRole("row", { name: /Avec Projet/ })
  ).toContainText("En discussion")

  await page.goto(`/clients?q=${company}`)
  await filter(page, "Clients", "Avec projet")
  await expect(rowNames(page, "Clients")).toHaveText(["Avec Projet"])
  await filter(page, "Clients", "Sans projet")
  await expect(rowNames(page, "Clients")).toHaveText(["Sans Projet"])
  await filter(page, "Clients", "Tous")
  await expect(rowNames(page, "Clients")).toHaveCount(2)
})

test("cliquer n'importe où sur une ligne ouvre la fiche avec son historique daté", async ({
  page
}) => {
  const company = uniqueTag("Fiche")
  await page.goto("/prospects")
  await addPerson(page, {
    firstName: "Claire",
    lastName: "Dumas",
    company,
    followUp: "Demain"
  })

  await page.goto(`/prospects?q=${company}`)
  await expect(panel(page, "Claire Dumas")).toHaveCount(0)
  const fiche = panel(page, "Claire Dumas")
  // A click landing before hydration is ignored: retry until the panel opens.
  await expect(async () => {
    await list(page, "Prospects")
      .getByRole("row", { name: /Claire Dumas/ })
      .getByText("Premier appel")
      .click()
    await expect(fiche).toBeVisible({ timeout: 1_000 })
  }).toPass()
  await expect(fiche).toContainText(company)
  await expect(fiche).toContainText("Premier appel")
  const today = new Date().toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short"
  })
  await expect(
    fiche.getByRole("region", { name: "Historique" }).getByRole("listitem")
  ).toHaveText([`${today}Ajouté`])
})

test("« À savoir » enregistré est conservé après rechargement", async ({
  page
}) => {
  const company = uniqueTag("Savoir")
  await page.goto("/prospects")
  await addPerson(page, { firstName: "Paul", lastName: "Noté", company })
  const fiche = panel(page, "Paul Noté")

  await fiche.getByLabel("À savoir").fill("Joignable le matin, décide seul.")
  await fiche.getByRole("button", { name: "Enregistrer" }).click()
  await expect(
    fiche.getByRole("button", { name: "Enregistrer" })
  ).toBeDisabled()

  await page.reload()

  await expect(panel(page, "Paul Noté").getByLabel("À savoir")).toHaveValue(
    "Joignable le matin, décide seul."
  )
})

test("sur téléphone, tablette et ordinateur, la fiche tient sans défilement horizontal", async ({
  page
}) => {
  const company = uniqueTag("Largeur")
  await page.goto("/clients")
  await addPerson(page, {
    type: "Client existant",
    firstName: "Lucie",
    lastName: "Largeur",
    company
  })
  await expect(page).toHaveURL(/personne=/)
  const url = page.url()

  for (const [width, height] of [
    [375, 812],
    [768, 1024],
    [1280, 800]
  ] as const) {
    await page.setViewportSize({ width, height })
    await page.goto(url)
    await expect(
      page.getByRole("heading", { name: "Lucie Largeur", level: 2 })
    ).toBeVisible()
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth
      )
    ).toBe(true)
  }
})
