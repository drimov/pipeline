import { existsSync, mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { ConfigProvider, Effect } from "effect"
import { describe, expect, it } from "vite-plus/test"

import { databaseLayer, SqliteDatabase } from "@/data/db"

describe("Base SQLite", () => {
  it("ouvre la base au chemin DATABASE_PATH de la configuration", async () => {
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
              ConfigProvider.fromEnvRecord({ DATABASE_PATH: path })
            )
          )
        )
      )

      expect(existsSync(path)).toBe(true)
    } finally {
      rmSync(folder, { recursive: true, force: true })
    }
  })
})
