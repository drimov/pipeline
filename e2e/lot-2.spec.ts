import { expect, test, type Page } from "@playwright/test"

type NewPerson = {
  type?: "Prospect" | "Client existant"
  firstName: string
  lastName: string
  phone?: string
  email?: string
  company?: string
  clientSince?: string
  followUp?: "Pas de relance" | "Aujourd’hui"
}

let sequence = 0

function uniqueName() {
  sequence += 1
  return {
    firstName: "Léa",
    lastName: `Roy-${Date.now().toString(36)}${sequence}`
  }
}

const fullName = (person: { firstName: string; lastName: string }) =>
  `${person.firstName} ${person.lastName}`

async function openForm(page: Page) {
  // The dev-only TanStack devtools trigger covers the add button at tablet width.
  await page.addStyleTag({
    content: '[data-testid="tanstack_devtools"] { display: none }'
  })
  const dialog = page.getByRole("dialog", { name: "Nouvelle personne" })
  // A click landing before hydration is ignored: retry until the dialog opens.
  await expect(async () => {
    await page.getByRole("button", { name: "Nouvelle personne" }).click()
    await expect(dialog).toBeVisible({ timeout: 1_000 })
  }).toPass()
  return dialog
}

async function fillForm(page: Page, person: NewPerson) {
  const dialog = await openForm(page)
  if (person.type)
    await dialog.getByRole("button", { name: person.type }).click()
  await dialog.getByLabel("Prénom", { exact: true }).fill(person.firstName)
  await dialog.getByLabel("Nom", { exact: true }).fill(person.lastName)
  if (person.company)
    await dialog.getByLabel("Entreprise (facultatif)").fill(person.company)
  if (person.phone)
    await dialog.getByLabel("Téléphone", { exact: true }).fill(person.phone)
  if (person.email)
    await dialog.getByLabel("Email", { exact: true }).fill(person.email)
  if (person.clientSince)
    await dialog
      .getByLabel("Client depuis (facultatif)")
      .fill(person.clientSince)
  if (person.followUp) {
    await dialog.getByLabel("Première relance").click()
    await page.getByRole("option", { name: person.followUp }).click()
  }
  return dialog
}

async function addPerson(page: Page, person: NewPerson) {
  const dialog = await fillForm(page, person)
  await dialog.getByRole("button", { name: /^Ajouter/ }).click()
  await expect(dialog).toBeHidden()
}

const listRow = (page: Page, list: "Prospects" | "Clients", name: string) =>
  page
    .getByRole("region", { name: list, exact: true })
    .getByRole("row", { name: new RegExp(name) })

const todayRow = (page: Page, name: string) =>
  page
    .getByRole("region", { name: "Qui appeler aujourd’hui" })
    .getByRole("listitem", { name })

test("un prospect ajouté apparaît dans Prospects et dans « À contacter »", async ({
  page
}) => {
  const person = { ...uniqueName(), phone: "06 11 22 33 44" }
  await page.goto("/prospects")

  await addPerson(page, person)

  await expect(listRow(page, "Prospects", fullName(person))).toContainText(
    "À contacter"
  )
  await page.goto("/pipeline")
  await expect(
    page
      .getByRole("region", { name: "À contacter", exact: true })
      .getByRole("button", { name: fullName(person), exact: true })
  ).toBeVisible()
})

test("un client existant ajouté est dans Clients, sans projet, avec « Client depuis » ou « Client existant »", async ({
  page
}) => {
  const since = { ...uniqueName(), email: "since@exemple.fr" }
  const existing = { ...uniqueName(), email: "existing@exemple.fr" }
  await page.goto("/clients")

  await addPerson(page, {
    ...since,
    type: "Client existant",
    clientSince: "2024-05"
  })
  await addPerson(page, { ...existing, type: "Client existant" })

  const sinceRow = listRow(page, "Clients", fullName(since))
  await expect(sinceRow).toContainText("Client depuis")
  await expect(sinceRow).toContainText("2024")
  await expect(listRow(page, "Clients", fullName(existing))).toContainText(
    "Client existant"
  )
  await page
    .getByRole("region", { name: "Clients", exact: true })
    .getByRole("button", { name: "Sans projet" })
    .click()
  await expect(sinceRow).toBeVisible()
  await expect(listRow(page, "Clients", fullName(existing))).toBeVisible()
  await page.goto("/pipeline")
  await expect(page.getByText(fullName(since))).toHaveCount(0)
})

test("sans téléphone ni email, l'ajout est refusé avec un message", async ({
  page
}) => {
  const person = uniqueName()
  await page.goto("/prospects")

  const dialog = await fillForm(page, person)
  await dialog.getByRole("button", { name: "Ajouter", exact: true }).click()

  await expect(
    dialog.getByText("Indique au moins un téléphone ou un email.")
  ).toBeVisible()
  await expect(dialog).toBeVisible()
  await page.reload()
  await expect(listRow(page, "Prospects", fullName(person))).toHaveCount(0)
})

test("sans relance la personne n'est pas dans Aujourd'hui ; avec « Aujourd'hui », elle y est", async ({
  page
}) => {
  const without = { ...uniqueName(), phone: "06 22 33 44 55" }
  const withToday = { ...uniqueName(), phone: "06 33 44 55 66" }
  await page.goto("/")

  await addPerson(page, { ...without, followUp: "Pas de relance" })
  await addPerson(page, { ...withToday, followUp: "Aujourd’hui" })

  await page.goto("/")
  await expect(todayRow(page, fullName(withToday))).toContainText(
    "Premier appel"
  )
  await expect(todayRow(page, fullName(without))).toHaveCount(0)
})

test("un doublon est signalé sans bloquer l'ajout", async ({ page }) => {
  const known = {
    ...uniqueName(),
    phone: "07 98 76 54 32",
    email: "doublon@exemple.fr"
  }
  await page.goto("/prospects")
  await addPerson(page, known)

  for (const [field, value, match] of [
    ["Téléphone", "0798765432", "même téléphone"],
    ["Email", "Doublon@Exemple.fr", "même email"]
  ] as const) {
    const dialog = await openForm(page)
    await dialog.getByLabel(field, { exact: true }).fill(value)
    await dialog.getByLabel(field, { exact: true }).blur()
    await expect(dialog.getByText(`Doublon possible :`)).toBeVisible()
    await expect(dialog).toContainText(
      `${fullName(known)} existe déjà (${match})`
    )
    await dialog.getByRole("button", { name: "Annuler" }).click()
  }

  const dialog = await fillForm(page, {
    firstName: known.firstName,
    lastName: known.lastName,
    email: "autre@exemple.fr"
  })
  await dialog.getByLabel("Email", { exact: true }).blur()
  await expect(dialog).toContainText(
    `${fullName(known)} existe déjà (même nom)`
  )
  await dialog.getByRole("button", { name: "Ajouter", exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(listRow(page, "Prospects", fullName(known))).toHaveCount(2)
})

test("après rechargement, la personne est toujours là avec « Ajouté » dans son historique", async ({
  page
}) => {
  const person = { ...uniqueName(), phone: "06 44 55 66 77" }
  await page.goto("/prospects")
  await addPerson(page, person)

  await page.reload()

  await expect(listRow(page, "Prospects", fullName(person))).toBeVisible()
  const panel = page.getByRole("complementary", { name: fullName(person) })
  await expect(panel.getByRole("region", { name: "Historique" })).toContainText(
    "Ajouté"
  )
})

for (const [device, width, height] of [
  ["téléphone", 375, 812],
  ["tablette", 768, 1024],
  ["ordinateur", 1280, 800]
] as const) {
  test(`sur ${device}, le formulaire et les écrans du lot tiennent sans défilement horizontal`, async ({
    page
  }) => {
    await page.setViewportSize({ width, height })
    const fitsWidth = () =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth
      )

    for (const path of ["/", "/prospects", "/clients"]) {
      await page.goto(path)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      expect(await fitsWidth()).toBe(true)
    }
    const dialog = await openForm(page)
    await dialog.getByRole("button", { name: "Client existant" }).click()
    await expect(dialog.getByLabel("Client depuis (facultatif)")).toBeVisible()
    expect(await fitsWidth()).toBe(true)
  })
}
