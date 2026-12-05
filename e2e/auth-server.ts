export const appPort = Number(process.env.E2E_PORT ?? 3100)

export const authPort = appPort + 1

export const authURL = `http://localhost:${authPort}`

export const authAccount = {
  email: "moi@exemple.fr",
  password: "Mot-de-passe-e2e-1"
}

// Throwaway values for the end-to-end server only: never used outside the tests.
export const authServerEnv = {
  TURSO_DATABASE_URL: ":memory:",
  AUTH_ENABLED: "true",
  AUTH_EMAIL: authAccount.email,
  AUTH_PASSWORD: authAccount.password,
  BETTER_AUTH_SECRET: "e2e-secret-jetable-de-trente-deux-caracteres",
  BETTER_AUTH_URL: authURL
}
