import type { RefusalReason, Source, Stage } from "@/data/person.repository"
import { refusalReasons, sources, stages } from "@/data/schema"
import { localDate, monthIndexOf, monthOf, yearOf } from "@/lib/calendar-date"
import {
  followUpOf,
  isOpenDeal,
  summarize,
  type PersonSummary,
  type Repositories
} from "@/services/person.service"

type Total = { amount: number; count: number }

export type SourceRow = {
  source: Source
  amount: number
  signed: number
  refused: number
  rate: number | null
  open: number
}

export type Dashboard = {
  month: {
    signed: Total
    atStake: Total
    overdue: number
    signingRate: { percent: number | null; signed: number; refused: number }
    byStage: Array<{ stage: Stage } & Total>
    biggest: PersonSummary[]
  }
  sources: {
    rows: SourceRow[]
    topSource: SourceRow | null
    bestRate: SourceRow | null
    worstRate: SourceRow | null
    reasons: Array<{ reason: RefusalReason; count: number }>
    refusals: number
  }
  year: {
    year: string
    total: number
    count: number
    average: number
    averageBasket: number
    months: Array<{ monthIndex: number; amount: number }>
    currentMonth: number
    bestMonth: { monthIndex: number; amount: number } | null
    monthsWithout: number[]
  }
}

const sum = (amounts: Array<number | null>) =>
  amounts.reduce<number>((total, amount) => total + (amount ?? 0), 0)

const percent = (part: number, whole: number) =>
  whole === 0 ? null : Math.round((part / whole) * 100)

export function createDashboardService(repositories: Repositories, now: Date) {
  const today = localDate(now)
  const year = yearOf(today)
  const currentMonth = monthIndexOf(today)

  return {
    getDashboard: async (): Promise<Dashboard> => {
      const people = await repositories.people.list()
      const signatures = (await repositories.signatures.list()).filter(
        (signature) => yearOf(signature.signedOn) === year
      )
      const refusals = (await repositories.history.list()).filter(
        (entry) =>
          (entry.kind === "refused" || entry.kind === "abandoned") &&
          entry.reason !== null &&
          yearOf(entry.date) === year
      )
      const sourceOf = new Map(
        people.map((person) => [person.id, person.source])
      )
      const openDeals = people.filter(isOpenDeal)
      const signedThisMonth = signatures.filter(
        (signature) => monthOf(signature.signedOn) === monthOf(today)
      )

      const rows = sources
        .map((source) => {
          const signed = signatures.filter(
            (signature) => (signature.source ?? "other") === source
          )
          const refused = refusals.filter(
            (entry) => (sourceOf.get(entry.personId) ?? "other") === source
          ).length
          return {
            source,
            amount: sum(signed.map((signature) => signature.amount)),
            signed: signed.length,
            refused,
            rate: percent(signed.length, signed.length + refused),
            open: people.filter(
              (person) =>
                person.type === "prospect" &&
                (person.source ?? "other") === source &&
                person.archivedAt === null &&
                person.refusalReason === null
            ).length
          }
        })
        .filter((row) => row.signed + row.refused + row.open > 0)
        .sort((a, b) => b.amount - a.amount)
      const rated = rows
        .filter((row): row is SourceRow & { rate: number } => row.rate !== null)
        .sort((a, b) => b.rate - a.rate)

      const months = Array.from({ length: 12 }, (_, monthIndex) => ({
        monthIndex,
        amount: sum(
          signatures
            .filter(
              (signature) => monthIndexOf(signature.signedOn) === monthIndex
            )
            .map((signature) => signature.amount)
        )
      }))
      const elapsed = months.slice(0, currentMonth + 1)
      const total = sum(signatures.map((signature) => signature.amount))
      const best = elapsed.reduce<{
        monthIndex: number
        amount: number
      } | null>(
        (top, month) =>
          month.amount > 0 && (!top || month.amount > top.amount) ? month : top,
        null
      )

      return {
        month: {
          signed: {
            amount: sum(signedThisMonth.map((signature) => signature.amount)),
            count: signedThisMonth.length
          },
          atStake: {
            amount: sum(openDeals.map((person) => person.amount)),
            count: openDeals.length
          },
          overdue: people.filter(
            (person) =>
              person.archivedAt === null &&
              person.refusalReason === null &&
              followUpOf(person, today)?.status === "overdue"
          ).length,
          signingRate: {
            percent: percent(
              signatures.length,
              signatures.length + refusals.length
            ),
            signed: signatures.length,
            refused: refusals.length
          },
          byStage: stages
            .filter((stage) => stage !== "signed")
            .map((stage) => {
              const deals = openDeals.filter((person) => person.stage === stage)
              return {
                stage,
                amount: sum(deals.map((person) => person.amount)),
                count: deals.length
              }
            }),
          biggest: openDeals
            .filter(
              (person): person is typeof person & { amount: number } =>
                person.amount !== null
            )
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 4)
            .map((person) => summarize(person, today))
        },
        sources: {
          rows,
          topSource: rows.find((row) => row.amount > 0) ?? null,
          bestRate: rated[0] ?? null,
          worstRate: rated.at(-1) ?? null,
          reasons: refusalReasons
            .map((reason) => ({
              reason,
              count: refusals.filter((entry) => entry.reason === reason).length
            }))
            .filter((row) => row.count > 0)
            .sort((a, b) => b.count - a.count),
          refusals: refusals.length
        },
        year: {
          year,
          total,
          count: signatures.length,
          average: Math.round(total / elapsed.length),
          averageBasket:
            signatures.length === 0 ? 0 : Math.round(total / signatures.length),
          months,
          currentMonth,
          bestMonth: best,
          monthsWithout: elapsed
            .filter((month) => month.amount === 0)
            .map((month) => month.monthIndex)
        }
      }
    }
  }
}
