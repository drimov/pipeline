import { DateTime } from "effect"
import { describe, expect, it } from "vite-plus/test"

import { openDatabase } from "@/data/db"
import { resetDatabase } from "@/data/reset-database"
import { historyEntries, people, signatures, user } from "@/data/schema"
import { seedDatabase } from "@/data/seed-database"

const now = DateTime.makeZonedUnsafe(
  { year: 2026, month: 12, day: 4, hour: 10 },
  { timeZone: "Europe/Paris", adjustForTimeZone: true }
)

describe("Remise à zéro de la base", () => {
  it("vide les personnes, l'historique et les signatures", async () => {
    const db = await openDatabase(":memory:")
    await seedDatabase(db, now)

    await resetDatabase(db)

    expect(await db.select().from(people)).toEqual([])
    expect(await db.select().from(historyEntries)).toEqual([])
    expect(await db.select().from(signatures)).toEqual([])
  })

  it("garde le compte", async () => {
    const db = await openDatabase(":memory:")
    await db
      .insert(user)
      .values({
        id: "compte",
        name: "Compte",
        email: "compte@example.com",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .run()

    await resetDatabase(db)

    expect(await db.select().from(user)).toHaveLength(1)
  })

  it("permet de recharger les données de démonstration ensuite", async () => {
    const db = await openDatabase(":memory:")
    await seedDatabase(db, now)

    await resetDatabase(db)
    await seedDatabase(db, now)

    expect(await db.select().from(people)).not.toEqual([])
  })
})
