import type { DateTime } from "effect"

import {
  claireSignatureMonth,
  seedCalendar,
  seedIds
} from "@/data/fakes/person.seed"
import type { Source } from "@/data/person.repository"
import type { Signature } from "@/data/signature.repository"

export function signatureSeed(now: DateTime.Zoned): Signature[] {
  const { today, currentMonth, dateIn } = seedCalendar(now)

  const past: Array<[number, string, number, Source]> = [
    [0, seedIds.hugo, 2400, "word-of-mouth"],
    [2, seedIds.elise, 4100, "linkedin"],
    [3, seedIds.lucie, 1800, "trade-show"],
    [4, seedIds.hugo, 6200, "word-of-mouth"],
    [5, seedIds.lucie, 3000, "trade-show"],
    [claireSignatureMonth(now), seedIds.claire, 3200, "website"],
    [9, seedIds.elise, 2600, "linkedin"],
    [10, seedIds.hugo, 4500, "word-of-mouth"]
  ]

  return [
    ...past
      .filter(([month]) => month < currentMonth)
      .map(([month, personId, amount, source], index) => ({
        id: `seed-signature-${index}`,
        personId,
        signedOn: dateIn(month, 12),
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
