import { claireSignatureMonth, seedIds } from "@/data/fakes/person.seed"
import type { Source } from "@/data/person.repository"
import type { Signature } from "@/data/signature.repository"
import { dateIn, localDate, monthIndexOf, yearOf } from "@/lib/calendar-date"

export function signatureSeed(now: Date): Signature[] {
  const today = localDate(now)
  const year = yearOf(today)
  const currentMonth = monthIndexOf(today)

  const past: Array<[number, string, number, Source]> = [
    [0, seedIds.hugo, 2400, "word-of-mouth"],
    [2, seedIds.elise, 4100, "linkedin"],
    [3, seedIds.lucie, 1800, "trade-show"],
    [4, seedIds.hugo, 6200, "word-of-mouth"],
    [5, seedIds.lucie, 3000, "trade-show"],
    [claireSignatureMonth(today), seedIds.claire, 3200, "website"],
    [9, seedIds.elise, 2600, "linkedin"],
    [10, seedIds.hugo, 4500, "word-of-mouth"]
  ]

  return [
    ...past
      .filter(([month]) => month < currentMonth)
      .map(([month, personId, amount, source], index) => ({
        id: `seed-signature-${index}`,
        personId,
        signedOn: dateIn(year, month, 12),
        amount,
        source
      })),
    {
      id: "seed-signature-camille",
      personId: seedIds.camille,
      signedOn: today,
      amount: 5600,
      source: "referral"
    }
  ]
}
