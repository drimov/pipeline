import { defineConfig, devices } from "@playwright/test"

import { authPort, authServerEnv, authURL } from "./e2e/auth-server"

const port = Number(process.env.E2E_PORT ?? 3100)

export default defineConfig({
  testDir: "e2e",
  outputDir: "e2e/.results",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${port}`,
    locale: "fr-FR",
    trace: "retain-on-failure"
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: `node e2e/reset-database.ts && vp dev --port ${port}`,
      url: `http://localhost:${port}`,
      env: {
        TURSO_DATABASE_URL: "file:e2e/.data/e2e.db",
        AUTH_ENABLED: "false"
      },
      reuseExistingServer: false,
      timeout: 120_000
    },
    {
      command: `vp dev --port ${authPort}`,
      url: authURL,
      env: authServerEnv,
      reuseExistingServer: false,
      timeout: 120_000
    }
  ]
})
