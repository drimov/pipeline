import { DateTime } from "effect"

import type { Person } from "@/data/person.repository"

export const seedIds = {
  claire: "seed-claire-martin",
  hugo: "seed-hugo-faure",
  lucie: "seed-lucie-moreau",
  elise: "seed-elise-carpentier",
  camille: "seed-camille-robin",
  nadia: "seed-nadia-benali",
  antoine: "seed-antoine-petit",
  margaux: "seed-margaux-besson",
  karim: "seed-karim-daoudi",
  sophie: "seed-sophie-lemaire",
  thomas: "seed-thomas-nguyen",
  julien: "seed-julien-roux",
  paul: "seed-paul-lefevre"
} as const

export function seedCalendar(now: DateTime.Zoned) {
  const { year, month } = DateTime.toParts(now)
  return {
    today: DateTime.formatIsoDate(now),
    year,
    currentMonth: month - 1,
    day: (offset: number) =>
      DateTime.formatIsoDate(DateTime.add(now, { days: offset })),
    dateIn: (monthIndex: number, day: number) =>
      DateTime.formatIsoDateUtc(
        DateTime.makeUnsafe({ year, month: monthIndex + 1, day })
      )
  }
}

export function claireSignatureMonth(now: DateTime.Zoned): number {
  return Math.max(seedCalendar(now).currentMonth - 3, 0)
}

const blank = {
  company: null,
  phone: null,
  email: null,
  source: null,
  referredBy: null,
  about: null,
  clientSince: null,
  stage: null,
  amount: null,
  refusalReason: null,
  refusedOn: null,
  followUpReason: null,
  followUpDate: null,
  followUpTime: null,
  followUpDoneOn: null,
  archivedAt: null
} satisfies Partial<Person>

export function personSeed(now: DateTime.Zoned): Person[] {
  const { today, day, year } = seedCalendar(now)
  const created = (daysAgo: number) =>
    DateTime.toDate(DateTime.subtract(now, { hours: daysAgo * 24 }))
  const claireMonth = String(claireSignatureMonth(now) + 1).padStart(2, "0")

  return [
    {
      ...blank,
      id: seedIds.claire,
      type: "client",
      firstName: "Claire",
      lastName: "Martin",
      company: "Studio Martin",
      phone: "06 22 71 48 05",
      email: "claire@studio-martin.fr",
      source: "website",
      about: "Préfère les échanges par email. Shooting chaque printemps.",
      clientSince: `${year}-${claireMonth}`,
      followUpReason: "Point à 3 mois",
      followUpDate: day(39),
      createdAt: created(200)
    },
    {
      ...blank,
      id: seedIds.hugo,
      type: "client",
      firstName: "Hugo",
      lastName: "Faure",
      company: "Faure Ébénisterie",
      phone: "06 71 09 54 28",
      email: "hugo@faure-ebenisterie.fr",
      source: "word-of-mouth",
      about: "Très bon ambassadeur, a déjà recommandé deux personnes.",
      clientSince: "2025-03",
      followUpReason: "Demander un avis Google",
      followUpDate: today,
      createdAt: created(400)
    },
    {
      ...blank,
      id: seedIds.lucie,
      type: "client",
      firstName: "Lucie",
      lastName: "Moreau",
      company: "Moreau Fleurs",
      phone: "06 33 82 15 40",
      email: "lucie@moreau-fleurs.fr",
      source: "trade-show",
      about: "Boutique fermée le lundi, appeler le mardi matin.",
      clientSince: "2025-01",
      stage: "in-discussion",
      amount: 3500,
      followUpReason: "Chiffrer la refonte de la boutique",
      followUpDate: day(5),
      createdAt: created(380)
    },
    {
      ...blank,
      id: seedIds.elise,
      type: "client",
      firstName: "Élise",
      lastName: "Carpentier",
      company: "Cabinet Carpentier & Associés",
      phone: "01 44 20 18 76",
      email: "e.carpentier@carpentier-avocats.fr",
      source: "linkedin",
      about: "Décide avec son associé, Me Garnier.",
      clientSince: "2024-05",
      stage: "negotiation",
      amount: 7200,
      followUpReason: "Valider le planning de livraison",
      followUpDate: today,
      followUpTime: "11:00",
      createdAt: created(560)
    },
    {
      ...blank,
      id: seedIds.camille,
      type: "client",
      firstName: "Camille",
      lastName: "Robin",
      company: "Robin Architecture",
      phone: "06 44 58 71 26",
      email: "camille@robin-archi.fr",
      source: "referral",
      referredBy: "Claire Martin",
      clientSince: today.slice(0, 7),
      stage: "signed",
      amount: 5600,
      followUpReason: "Réunion de lancement",
      followUpDate: day(4),
      createdAt: created(40)
    },
    {
      ...blank,
      id: seedIds.nadia,
      type: "prospect",
      firstName: "Nadia",
      lastName: "Benali",
      company: "Benali Conseil",
      phone: "06 47 19 33 82",
      email: "nadia@benali-conseil.fr",
      source: "linkedin",
      about: "Budget gelé jusqu’à l’an prochain : relancer en janvier.",
      stage: "in-discussion",
      refusalReason: "timing",
      refusedOn: day(-9),
      createdAt: created(30)
    },
    {
      ...blank,
      id: seedIds.antoine,
      type: "prospect",
      firstName: "Antoine",
      lastName: "Petit",
      company: "Petit Menuiserie",
      phone: "06 58 30 12 47",
      email: "antoine@petit-menuiserie.fr",
      source: "website",
      stage: "in-discussion",
      amount: 2400,
      followUpReason: "Envoyer la proposition",
      followUpDate: day(5),
      createdAt: created(12)
    },
    {
      ...blank,
      id: seedIds.margaux,
      type: "prospect",
      firstName: "Margaux",
      lastName: "Besson",
      company: "Atelier Besson",
      phone: "06 12 48 90 33",
      email: "margaux@atelier-besson.fr",
      source: "referral",
      referredBy: "Hugo Faure",
      about: "Décide seule. Sensible aux délais plus qu’au prix.",
      stage: "negotiation",
      amount: 4800,
      followUpReason: "Relancer le devis du site vitrine",
      followUpDate: day(-3),
      createdAt: created(16)
    },
    {
      ...blank,
      id: seedIds.karim,
      type: "prospect",
      firstName: "Karim",
      lastName: "Daoudi",
      company: "Daoudi Plomberie",
      phone: "07 81 22 05 64",
      email: "contact@daoudi-plomberie.fr",
      source: "word-of-mouth",
      stage: "in-discussion",
      amount: 1800,
      followUpReason: "Rappeler, absent mardi",
      followUpDate: day(-1),
      createdAt: created(20)
    },
    {
      ...blank,
      id: seedIds.sophie,
      type: "prospect",
      firstName: "Sophie",
      lastName: "Lemaire",
      email: "sophie.lemaire@gmail.com",
      source: "trade-show",
      stage: "to-contact",
      followUpReason: "Premier appel : prise de rendez-vous en ligne",
      followUpDate: today,
      createdAt: created(6)
    },
    {
      ...blank,
      id: seedIds.thomas,
      type: "prospect",
      firstName: "Thomas",
      lastName: "Nguyen",
      company: "Brasserie du Port",
      phone: "06 90 31 44 17",
      email: "thomas@brasserieduport.fr",
      source: "linkedin",
      about: "Joignable après le service de midi, vers 14 h 30.",
      stage: "in-discussion",
      amount: 3200,
      followUpReason: "Envoyer les exemples de menus en ligne",
      followUpDate: today,
      followUpTime: "14:30",
      createdAt: created(8)
    },
    {
      ...blank,
      id: seedIds.julien,
      type: "prospect",
      firstName: "Julien",
      lastName: "Roux",
      company: "Roux Paysage",
      phone: "06 03 58 21 90",
      source: "linkedin",
      stage: "to-contact",
      followUpReason: "Premier appel",
      followUpDate: today,
      createdAt: created(1)
    },
    {
      ...blank,
      id: seedIds.paul,
      type: "prospect",
      firstName: "Paul",
      lastName: "Lefèvre",
      company: "Lefèvre Traiteur & Réceptions de la Vallée",
      phone: "06 85 47 12 93",
      source: "trade-show",
      about:
        "Rencontré au salon des artisans. Voulait un site pour son activité traiteur, mais a finalement confié le projet à son neveu, étudiant en développement web. Fiche gardée pour mémoire.",
      stage: "to-contact",
      archivedAt: day(-20),
      createdAt: created(90)
    }
  ]
}
