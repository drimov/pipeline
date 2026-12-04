import { expect, test, type Page } from "@playwright/test"

type NewPerson = {
  firstName: string
  lastName: string
  phone: string
  email?: string
  followUp?: "Aujourd’hui"
}

let sequence = 0

function uniqueName(firstName: string) {
  sequence += 1
  return {
    firstName,
    lastName: `Roy-${Date.now().toString(36)}${sequence}`
  }
}

const fullName = (person: { firstName: string; lastName: string }) =>
  `${person.firstName} ${person.lastName}`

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
  await dialog.getByLabel("Prénom", { exact: true }).fill(person.firstName)
  await dialog.getByLabel("Nom", { exact: true }).fill(person.lastName)
  await dialog.getByLabel("Téléphone", { exact: true }).fill(person.phone)
  if (person.email)
    await dialog.getByLabel("Email", { exact: true }).fill(person.email)
  if (person.followUp) {
    await dialog.getByLabel("Première relance").click()
    await page.getByRole("option", { name: person.followUp }).click()
  }
  await dialog.getByRole("button", { name: /^Ajouter/ }).click()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(/personne=/)
}

const fiche = (page: Page, name: string) =>
  page.getByRole("complementary", { name })

async function openEditForm(page: Page, name: string) {
  await hideDevtools(page)
  const dialog = page.getByRole("dialog", { name: "Modifier la personne" })
  // A click landing before hydration is ignored: retry until the dialog opens.
  await expect(async () => {
    await fiche(page, name)
      .getByRole("button", { name: "Modifier", exact: true })
      .first()
      .click()
    await expect(dialog).toBeVisible({ timeout: 1_000 })
  }).toPass()
  return dialog
}

test("un nouveau téléphone apparaît partout et « Coordonnées modifiées » est ajouté à l'historique", async ({
  page
}) => {
  const person = uniqueName("Margaux")
  const name = fullName(person)
  await page.goto("/")
  await addPerson(page, {
    ...person,
    phone: "06 12 00 00 01",
    followUp: "Aujourd’hui"
  })

  const dialog = await openEditForm(page, name)
  await expect(dialog.getByLabel("Téléphone", { exact: true })).toHaveValue(
    "06 12 00 00 01"
  )
  await dialog.getByLabel("Téléphone", { exact: true }).fill("07 98 00 00 02")
  await dialog.getByRole("button", { name: "Enregistrer" }).click()
  await expect(dialog).toBeHidden()

  const panel = fiche(page, name)
  await expect(
    panel.getByRole("link", { name: "07 98 00 00 02" })
  ).toBeVisible()
  await expect(panel.getByText("06 12 00 00 01")).toHaveCount(0)
  await expect(
    panel.getByRole("region", { name: "Historique" }).getByRole("listitem")
  ).toContainText(["Coordonnées modifiées", "Ajouté"])
  await expect(
    page
      .getByRole("region", { name: "Qui appeler aujourd’hui" })
      .getByRole("listitem", { name })
      .getByRole("link", { name: `Appeler ${name}` })
  ).toHaveAttribute("href", "tel:0798000002")

  await page.goto(`/prospects?q=${encodeURIComponent(person.lastName)}`)
  const newPhone = fiche(page, name).getByRole("link", {
    name: "07 98 00 00 02"
  })
  // A click landing before hydration is ignored: retry until the panel opens.
  await expect(async () => {
    await page
      .getByRole("region", { name: "Prospects", exact: true })
      .getByRole("row", { name: new RegExp(name) })
      .click()
    await expect(newPhone).toBeVisible({ timeout: 1_000 })
  }).toPass()
})

test("vider téléphone et email est refusé", async ({ page }) => {
  const person = uniqueName("Inès")
  const name = fullName(person)
  await page.goto("/prospects")
  await addPerson(page, {
    ...person,
    phone: "06 12 00 00 03",
    email: "ines@exemple.fr"
  })

  const dialog = await openEditForm(page, name)
  await dialog.getByLabel("Téléphone", { exact: true }).fill("")
  await dialog.getByLabel("Email", { exact: true }).fill("")
  await dialog.getByRole("button", { name: "Enregistrer" }).click()

  await expect(
    dialog.getByText("Indique au moins un téléphone ou un email.")
  ).toBeVisible()
  await expect(dialog).toBeVisible()
  await page.reload()
  const panel = fiche(page, name)
  await expect(
    panel.getByRole("link", { name: "06 12 00 00 03" })
  ).toBeVisible()
  await expect(
    panel.getByRole("link", { name: "ines@exemple.fr" })
  ).toBeVisible()
  await expect(
    panel.getByRole("region", { name: "Historique" })
  ).not.toContainText("Coordonnées modifiées")
})

test("ses propres coordonnées ne déclenchent aucun avertissement de doublon", async ({
  page
}) => {
  const other = uniqueName("Hugo")
  const person = uniqueName("Claire")
  const name = fullName(person)
  await page.goto("/prospects")
  await addPerson(page, { ...other, phone: "06 12 00 00 04" })
  await addPerson(page, {
    ...person,
    phone: "06 12 00 00 05",
    email: "claire@exemple.fr"
  })

  const dialog = await openEditForm(page, name)
  for (const field of ["Prénom", "Nom", "Téléphone", "Email"])
    await dialog.getByLabel(field, { exact: true }).focus()
  await dialog.getByLabel("Entreprise (facultatif)").focus()
  await page.waitForLoadState("networkidle")
  await expect(dialog.getByText("Doublon possible :")).toHaveCount(0)
  await dialog.getByRole("button", { name: "Enregistrer" }).click()
  await expect(dialog).toBeHidden()

  const again = await openEditForm(page, name)
  await again.getByLabel("Téléphone", { exact: true }).fill("0612000004")
  await again.getByLabel("Téléphone", { exact: true }).blur()
  await expect(again).toContainText(
    `${fullName(other)} existe déjà (même téléphone)`
  )
})

test("une modification enregistrée est conservée après rechargement", async ({
  page
}) => {
  const person = uniqueName("Paul")
  await page.goto("/prospects")
  await addPerson(page, { ...person, phone: "06 12 00 00 06" })

  const dialog = await openEditForm(page, fullName(person))
  await dialog.getByLabel("Nom", { exact: true }).fill(`${person.lastName}-Bis`)
  await dialog.getByLabel("Entreprise (facultatif)").fill("Atelier Bis")
  await dialog.getByLabel("Email", { exact: true }).fill("paul@bis.fr")
  await dialog.getByRole("button", { name: "Enregistrer" }).click()
  await expect(dialog).toBeHidden()

  await page.reload()

  const renamed = `${person.firstName} ${person.lastName}-Bis`
  const panel = fiche(page, renamed)
  await expect(panel).toContainText("Atelier Bis")
  await expect(panel.getByRole("link", { name: "paul@bis.fr" })).toBeVisible()
  await expect(panel.getByRole("region", { name: "Historique" })).toContainText(
    "Coordonnées modifiées"
  )
  await expect(
    page
      .getByRole("region", { name: "Prospects", exact: true })
      .getByRole("row", { name: new RegExp(renamed) })
  ).toBeVisible()
})

for (const [device, width, height] of [
  ["téléphone", 375, 812],
  ["tablette", 768, 1024],
  ["ordinateur", 1280, 800]
] as const) {
  test(`sur ${device}, le formulaire de modification tient sans défilement horizontal`, async ({
    page
  }) => {
    const person = uniqueName("Lucie")
    await page.goto("/prospects")
    await addPerson(page, { ...person, phone: "06 12 00 00 07" })
    const url = page.url()
    await page.setViewportSize({ width, height })
    await page.goto(url)
    await hideDevtools(page)

    const dialog = page.getByRole("dialog", { name: "Modifier la personne" })
    await expect(async () => {
      await page
        .getByRole("button", { name: "Modifier", exact: true })
        .first()
        .click()
      await expect(dialog).toBeVisible({ timeout: 1_000 })
    }).toPass()

    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth
      )
    ).toBe(true)
  })
}
