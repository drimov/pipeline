import { existsSync, mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { ConfigProvider, Effect } from "effect"
import { describe, expect, it } from "vite-plus/test"

import { databaseLayer, SqliteDatabase } from "@/data/db"

describe("Base SQLite", () => {
  it("ouvre la base au chemin TURSO_DATABASE_URL de la configuration", async () => {
    const folder = mkdtempSync(join(tmpdir(), "pipeline-"))
    const path = join(folder, "configuree.db")
    try {
      await Effect.runPromise(
        Effect.gen(function* () {
          const db = yield* SqliteDatabase
          db.$client.close()
        }).pipe(
          Effect.provide(databaseLayer),
          Effect.provide(
            ConfigProvider.layer(
              ConfigProvider.fromEnvRecord({
                TURSO_DATABASE_URL: `file:${path}`
              })
            )
          )
        )
      )

      expect(existsSync(path)).toBe(true)
    } finally {
      globalThis.gc?.()
      await new Promise((resolve) => setTimeout(resolve, 0))
      rmSync(folder, { recursive: true, force: true })
    }
  })
})
