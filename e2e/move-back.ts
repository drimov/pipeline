import { eq } from "drizzle-orm"

import { openDatabase } from "@/data/db"
import { historyEntries, people } from "@/data/schema"

function earlier<Day extends string | null>(day: Day, days: number): Day {
  if (day === null) return day
  const date = new Date(`${day}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() - days)
  return date.toISOString().slice(0, 10) as Day
}

// The server clock cannot be moved: moving a person's dates back by N days
// in the e2e database is how a test sees that person N days later.
export async function moveBack(personId: string, days: number) {
  const db = await openDatabase("file:e2e/.data/e2e.db")
  try {
    await db.transaction(async (tx) => {
      const person = await tx
        .select()
        .from(people)
        .where(eq(people.id, personId))
        .get()
      if (!person) throw new Error(`Personne introuvable : ${personId}`)
      await tx
        .update(people)
        .set({
          followUpDate: earlier(person.followUpDate, days),
          followUpDoneOn: earlier(person.followUpDoneOn, days)
        })
        .where(eq(people.id, personId))
        .run()
      for (const entry of await tx
        .select()
        .from(historyEntries)
        .where(eq(historyEntries.personId, personId))
        .all())
        await tx
          .update(historyEntries)
          .set({ date: earlier(entry.date, days) })
          .where(eq(historyEntries.id, entry.id))
          .run()
    })
  } finally {
    db.$client.close()
  }
}
