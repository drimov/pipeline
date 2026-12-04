import type {
  FollowUp,
  RefusalReason,
  Source,
  Stage,
  StageChoice
} from "@/services/person.service"

export const stageLabels: Record<StageChoice, string> = {
  "to-contact": "À contacter",
  "in-discussion": "En discussion",
  negotiation: "Négociation",
  signed: "Signé",
  none: "Pas de projet"
}

export const stageBadgeVariant = {
  "to-contact": "muted",
  "in-discussion": "contact",
  negotiation: "negotiation",
  signed: "won"
} as const satisfies Record<Stage, string>

export const stageBarClass: Record<StageChoice, string> = {
  "to-contact": "bg-muted-foreground",
  "in-discussion": "bg-status-contact",
  negotiation: "bg-status-negotiation",
  signed: "bg-status-won",
  none: "bg-muted-foreground"
}

export const stageChartColor: Record<Stage, string> = {
  "to-contact": "var(--muted-foreground)",
  "in-discussion": "var(--status-contact)",
  negotiation: "var(--status-negotiation)",
  signed: "var(--status-won)"
}

export const stageBarHoverClass: Record<StageChoice, string> = {
  "to-contact": "group-hover/stage:bg-muted-foreground",
  "in-discussion": "group-hover/stage:bg-status-contact",
  negotiation: "group-hover/stage:bg-status-negotiation",
  signed: "group-hover/stage:bg-status-won",
  none: "group-hover/stage:bg-muted-foreground"
}

export const stageTextClass: Record<StageChoice, string> = {
  "to-contact": "text-muted-foreground",
  "in-discussion": "text-status-contact",
  negotiation: "text-status-negotiation",
  signed: "text-status-won",
  none: "text-muted-foreground"
}

export const stageBorderClass: Record<Stage, string> = {
  "to-contact": "border-muted-foreground",
  "in-discussion": "border-status-contact",
  negotiation: "border-status-negotiation",
  signed: "border-status-won"
}

export const sourceLabels: Record<Source, string> = {
  linkedin: "LinkedIn",
  referral: "Recommandation",
  "trade-show": "Salon",
  website: "Site web",
  "word-of-mouth": "Bouche-à-oreille",
  other: "Autre"
}

export const reasonLabels: Record<RefusalReason, string> = {
  price: "Prix",
  timing: "Timing",
  competitor: "Concurrent",
  "no-need": "Pas le besoin",
  "no-answer": "Sans réponse",
  other: "Autre"
}

const months = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc."
]

export const monthShortLabels = months
export const monthInitials = "JFMAMJJASOND".split("")

export function formatAmount(amount: number | null): string {
  return amount === null
    ? ""
    : `${new Intl.NumberFormat("fr-FR").format(amount)} €`
}

export function formatDay(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short"
  })
}

export function formatLongDay(date: string): string {
  const label = new Date(`${date}T12:00:00`).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long"
  })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function formatMonth(month: string): string {
  const [year = "", index = "1"] = month.split("-")
  return `${months[Number(index) - 1] ?? ""} ${year}`
}

export function followUpWhen(followUp: FollowUp): string {
  const { daysFromToday: days, date, time } = followUp
  const day =
    days === 0
      ? "aujourd’hui"
      : days === 1
        ? "demain"
        : days === -1
          ? "hier"
          : days < 0
            ? `il y a ${-days} j`
            : formatDay(date)
  return time ? `${day} à ${time}` : day
}

export function clientSinceLabel(clientSince: string | null): string {
  return clientSince
    ? `Client depuis ${formatMonth(clientSince)}`
    : "Client existant"
}
