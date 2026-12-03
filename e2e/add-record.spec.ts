import { expect, test, type Page } from "@playwright/test"

type Fields = {
  firstName: string
  lastName: string
  email: string
  phone: string
  company?: string
}

const labels = {
  firstName: "Prénom",
  lastName: "Nom",
  email: "Email",
  phone: "Téléphone",
  company: "Entreprise (facultatif)"
} as const

function uniqueRecord(): Fields {
  const suffix = Date.now().toString(36)
  return {
    firstName: "Ana",
    lastName: `Durand-${suffix}`,
    email: `ana.${suffix}@exemple.fr`,
    phone: "06 01 02 03 04"
  }
}

async function submitRecord(page: Page, fields: Fields) {
  const dialog = page.getByRole("dialog", { name: "Nouvelle fiche" })
  // A click landing before hydration is ignored: retry until the dialog opens.
  await expect(async () => {
    await page.getByRole("button", { name: "Nouvelle fiche" }).click()
    await expect(dialog).toBeVisible({ timeout: 1_000 })
  }).toPass()
  for (const [field, value] of Object.entries(fields)) {
    await dialog
      .getByLabel(labels[field as keyof Fields], { exact: true })
      .fill(value)
  }
  await dialog.getByRole("button", { name: "Ajouter", exact: true }).click()
  return dialog
}

const prospect = (page: Page) =>
  page.getByRole("region", { name: "Prospect", exact: true })

test("une fiche ajoutée apparaît dans Prospect et y reste après rechargement", async ({
  page
}) => {
  const record = { ...uniqueRecord(), company: "Atelier Durand" }
  await page.goto("/")

  const dialog = await submitRecord(page, record)

  await expect(dialog).toBeHidden()
  const card = prospect(page).getByRole("article", {
    name: `${record.firstName} ${record.lastName}`
  })
  await expect(card).toBeVisible()
  await expect(card).toContainText(record.email)

  await page.reload()
  await expect(card).toBeVisible()
})

test("une fiche sans entreprise est créée", async ({ page }) => {
  const record = uniqueRecord()
  await page.goto("/")

  await submitRecord(page, record)

  await expect(
    prospect(page).getByRole("article", {
      name: `${record.firstName} ${record.lastName}`
    })
  ).toBeVisible()
})

for (const [name, field, value, message] of [
  ["un champ obligatoire vide", "email", "", "Champ obligatoire"],
  ["un prénom trop court", "firstName", "Lu", "3 caractères minimum"],
  ["un email mal formé", "email", "ana@exemple", "Adresse email invalide"],
  [
    "un téléphone mal formé",
    "phone",
    "06 12 ab 56 78",
    "Numéro de téléphone invalide"
  ]
] as const) {
  test(`le serveur refuse ${name} et l'erreur s'affiche sous le champ`, async ({
    page
  }) => {
    const record = { ...uniqueRecord(), [field]: value }
    await page.goto("/")

    const dialog = await submitRecord(page, record)

    const input = dialog.getByLabel(labels[field], { exact: true })
    await expect(input).toHaveAttribute("aria-invalid", "true")
    await expect(dialog.getByText(message, { exact: true })).toBeVisible()
    await expect(dialog.getByRole("alert")).toHaveCount(0)
    await expect(
      prospect(page).getByRole("article", {
        name: `${record.firstName} ${record.lastName}`
      })
    ).toHaveCount(0)
  })
}
