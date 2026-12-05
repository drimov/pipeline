import { expect, test, type Page } from "@playwright/test"

import { authAccount, authURL } from "./auth-server"

let client = 0

async function asNewClient(page: Page) {
  // Better Auth limits sign-in attempts per client address: each test is its own client.
  client += 1
  await page
    .context()
    .setExtraHTTPHeaders({ "x-forwarded-for": `10.12.${client}.1` })
}

async function hideDevtools(page: Page) {
  // The dev-only TanStack devtools trigger covers buttons at some widths.
  await page.addStyleTag({
    content: '[data-testid="tanstack_devtools"] { display: none }'
  })
}

async function submitSignIn(page: Page, email: string, password: string) {
  await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible()
  await hideDevtools(page)
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Mot de passe").fill(password)
  await page.getByRole("button", { name: "Se connecter" }).click()
}

async function signIn(page: Page) {
  await page.goto("/connexion")
  const navigation = page.getByRole("navigation", {
    name: "Navigation principale"
  })
  // A submit landing before hydration reloads the page: retry until the app opens.
  await expect(async () => {
    if (new URL(page.url()).pathname === "/connexion")
      await submitSignIn(page, authAccount.email, authAccount.password)
    await expect(navigation).toBeVisible({ timeout: 2_000 })
  }).toPass()
}

const signOutButton = (page: Page) =>
  page.getByRole("button", { name: "Se déconnecter" }).filter({ visible: true })

async function signOut(page: Page) {
  await hideDevtools(page)
  // A click landing before hydration is ignored: retry until the sign-in page shows.
  await expect(async () => {
    if (new URL(page.url()).pathname !== "/connexion")
      await signOutButton(page).click()
    await expect(page).toHaveURL(/\/connexion$/, { timeout: 2_000 })
  }).toPass()
}

type ServerFnCall = { url: string; method: string }

async function captureServerFnCalls(page: Page, open: () => Promise<void>) {
  const calls: ServerFnCall[] = []
  page.on("request", (request) => {
    if (request.url().includes("/_serverFn/"))
      calls.push({ url: request.url(), method: request.method() })
  })
  await open()
  return calls
}

const replay = (
  page: Page,
  call: ServerFnCall,
  headers: Record<string, string>
) => page.request.fetch(call.url, { method: call.method, headers })

test("authentification désactivée : l'appli s'ouvre sans écran de connexion", async ({
  page
}) => {
  await page.goto("/pipeline")

  await expect(page).toHaveURL(/\/pipeline$/)
  await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Connexion" })).toHaveCount(0)
  await expect(
    page.getByRole("button", { name: "Se déconnecter" })
  ).toHaveCount(0)

  await page.goto("/connexion")
  await expect(page).not.toHaveURL(/\/connexion/)
})

test("une server function appelée depuis un autre site est refusée", async ({
  page,
  baseURL
}) => {
  await page.goto("/")
  // A click before hydration does a full-page load, rendered on the server with no server function call to capture.
  await page.waitForLoadState("networkidle")
  const calls = await captureServerFnCalls(page, async () => {
    await page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("link", { name: /Pipeline/ })
      .click()
    await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible()
  })
  expect(calls.length).toBeGreaterThan(0)

  const crossSite = await Promise.all(
    calls.map((call) =>
      replay(page, call, {
        origin: "https://autre-site.example",
        "sec-fetch-site": "cross-site"
      })
    )
  )
  expect(crossSite.map((reply) => reply.status())).toEqual(calls.map(() => 403))

  const sameOrigin = await Promise.all(
    calls.map((call) => replay(page, call, { origin: baseURL ?? "" }))
  )
  expect(sameOrigin.map((reply) => reply.status())).not.toContain(403)
})

test.describe("authentification activée", () => {
  test.use({ baseURL: authURL })

  test.beforeEach(async ({ page }) => {
    await asNewClient(page)
  })

  test("sans session, une page renvoie à la connexion", async ({ page }) => {
    for (const path of ["/", "/pipeline", "/clients", "/tableau-de-bord"]) {
      await page.goto(path)
      await expect(page).toHaveURL(/\/connexion$/)
      await expect(
        page.getByRole("heading", { name: "Connexion" })
      ).toBeVisible()
    }
  })

  test("de mauvais identifiants affichent une erreur et n'ouvrent pas l'appli", async ({
    page
  }) => {
    await page.goto("/connexion")
    await expect(async () => {
      await submitSignIn(page, authAccount.email, "mauvais-mot-de-passe")
      await expect(page.getByRole("alert")).toHaveText(
        "Email ou mot de passe incorrect.",
        { timeout: 2_000 }
      )
    }).toPass()

    await page.goto("/pipeline")
    await expect(page).toHaveURL(/\/connexion$/)
  })

  test("se connecter ouvre l'appli, se déconnecter ramène à la connexion", async ({
    page
  }) => {
    await signIn(page)
    await page.goto("/pipeline")
    await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible()

    await signOut(page)

    await page.goto("/pipeline")
    await expect(page).toHaveURL(/\/connexion$/)
  })

  test("une server function appelée sans session est refusée", async ({
    page
  }) => {
    await signIn(page)
    const calls = await captureServerFnCalls(page, async () => {
      await page
        .getByRole("navigation", { name: "Navigation principale" })
        .getByRole("link", { name: /Pipeline/ })
        .click()
      await expect(
        page.getByRole("heading", { name: "Pipeline" })
      ).toBeVisible()
    })
    const signedInReplies = await Promise.all(
      calls.map((call) => replay(page, call, { origin: authURL }))
    )
    expect(signedInReplies.map((reply) => reply.status())).not.toContain(401)

    await signOut(page)

    const replies = await Promise.all(
      calls.map((call) => replay(page, call, { origin: authURL }))
    )
    const refused = replies.filter((reply) => reply.status() === 401)
    expect(refused.length).toBeGreaterThan(0)
    for (const reply of refused)
      expect(await reply.text()).toContain("Connexion requise")
  })

  test("trop de tentatives bloquent la connexion un moment", async ({
    page
  }) => {
    await page.goto("/connexion")
    await expect(async () => {
      await submitSignIn(page, authAccount.email, "mauvais-mot-de-passe")
      await expect(page.getByRole("alert")).toHaveText(/Trop de tentatives/, {
        timeout: 1_000
      })
    }).toPass()
  })

  for (const [device, width, height] of [
    ["téléphone", 375, 812],
    ["tablette", 768, 1024]
  ] as const) {
    test(`sur ${device}, Se déconnecter est à côté du thème et ramène à la connexion`, async ({
      page
    }) => {
      await page.setViewportSize({ width, height })
      await signIn(page)
      await hideDevtools(page)

      const themeToggle = page
        .getByRole("button", { name: "Basculer le thème clair / sombre" })
        .filter({ visible: true })
      const themeBox = await themeToggle.boundingBox()
      const signOutBox = await signOutButton(page).boundingBox()
      expect(themeBox && signOutBox).toBeTruthy()
      expect(Math.abs((themeBox?.y ?? 0) - (signOutBox?.y ?? 0))).toBeLessThan(
        8
      )
      expect(Math.abs((themeBox?.x ?? 0) - (signOutBox?.x ?? 0))).toBeLessThan(
        120
      )

      await signOut(page)
    })
  }
})
