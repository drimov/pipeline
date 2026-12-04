import { seedIds } from "@/data/fakes/person.seed"
import type { HistoryEntry, HistoryKind } from "@/data/history-entry.repository"
import type { RefusalReason } from "@/data/person.repository"
import {
  addDays,
  dateIn,
  localDate,
  monthIndexOf,
  yearOf
} from "@/lib/calendar-date"

const reasonLabels: Record<RefusalReason, string> = {
  price: "Prix",
  timing: "Timing",
  competitor: "Concurrent",
  "no-need": "Pas le besoin",
  "no-answer": "Sans réponse",
  other: "Autre"
}

export function historyEntrySeed(now: Date): HistoryEntry[] {
  const today = localDate(now)
  const year = yearOf(today)
  const currentMonth = monthIndexOf(today)
  const day = (offset: number) => addDays(today, offset)

  const entries: Array<[string, string, HistoryKind, string]> = [
    [seedIds.claire, day(-14), "note", "Site livré, facture réglée"],
    [seedIds.hugo, day(-50), "note", "A recommandé Margaux Besson"],
    [
      seedIds.lucie,
      day(-3),
      "stage",
      "Nouveau projet : refonte de la boutique"
    ],
    [
      seedIds.elise,
      day(-4),
      "note",
      "Devis espace client accepté sous réserve des délais"
    ],
    [seedIds.camille, day(-25), "created", "Ajoutée, recommandée par Claire"],
    [seedIds.camille, today, "signed", "Signé, devient client"],
    [seedIds.nadia, day(-30), "created", "Ajoutée depuis LinkedIn"],
    [seedIds.antoine, day(-12), "created", "Ajouté depuis le site web"],
    [seedIds.antoine, day(-1), "note", "Appel, demande une proposition écrite"],
    [seedIds.margaux, day(-16), "note", "Premier appel, recommandée par Hugo"],
    [seedIds.margaux, day(-10), "note", "Rendez-vous découverte, 45 min"],
    [seedIds.margaux, day(-3), "stage", "Passé en Négociation"],
    [seedIds.margaux, day(-3), "note", "Devis envoyé : 4 800 €"],
    [seedIds.karim, day(-2), "note", "Messagerie, message laissé"],
    [seedIds.sophie, day(-6), "created", "Ajoutée depuis un salon local"],
    [seedIds.thomas, day(-7), "note", "Intéressé, veut voir des exemples"],
    [seedIds.julien, day(-1), "created", "Ajouté depuis LinkedIn"],
    [seedIds.paul, day(-90), "created", "Ajouté au salon des artisans"],
    [seedIds.paul, day(-20), "archived", "Archivé"]
  ]

  const pastRefusals: Array<[number, string, RefusalReason]> = [
    [1, seedIds.paul, "no-answer"],
    [2, seedIds.antoine, "price"],
    [3, seedIds.karim, "no-need"],
    [4, seedIds.paul, "no-answer"],
    [6, seedIds.thomas, "price"],
    [7, seedIds.antoine, "competitor"],
    [9, seedIds.karim, "timing"],
    [10, seedIds.thomas, "no-answer"]
  ]

  return [
    ...pastRefusals
      .filter(([month]) => month < currentMonth)
      .map(([month, personId, reason]) => ({
        personId,
        date: dateIn(year, month, 15),
        kind: "refused" as const,
        text: `Pas intéressé · ${reasonLabels[reason]}`,
        reason
      })),
    {
      personId: seedIds.nadia,
      date: day(-9),
      kind: "refused" as const,
      text: "Pas intéressé · Timing",
      reason: "timing" as const
    },
    ...entries.map(([personId, date, kind, text]) => ({
      personId,
      date,
      kind,
      text,
      reason: null
    }))
  ].map((entry, index) => ({ ...entry, id: `seed-history-${index}` }))
}
