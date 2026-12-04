import { cn } from "cn"

import {
  formatAmount,
  monthInitials,
  monthShortLabels
} from "@/routes/-components/labels"
import {
  Panel,
  StatTile,
  heightClass,
  plural
} from "@/routes/tableau-de-bord/-components/dashboard-parts"
import type { Dashboard } from "@/services/dashboard.service"

export function YearView({
  year,
  atStake
}: {
  year: Dashboard["year"]
  atStake: number
}) {
  const max = Math.max(0, ...year.months.map((month) => month.amount))
  const best = year.bestMonth
  const labelled = (monthIndex: number) =>
    monthIndex === year.currentMonth || monthIndex === best?.monthIndex
  const chartLabel = `Chiffre signé par mois en ${year.year} : ${year.months
    .map(
      (month) =>
        `${monthShortLabels[month.monthIndex]} ${formatAmount(month.amount)}`
    )
    .join(", ")}`

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(15rem,1fr)] lg:items-start">
      <div className="flex min-w-0 flex-col gap-4">
        <section
          aria-labelledby="year-total"
          className="flex flex-col gap-3 border bg-card p-4 sm:p-6"
        >
          <h2
            id="year-total"
            className="font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase italic lg:text-xs"
          >
            Chiffre d’affaires signé
          </h2>
          <p className="flex flex-wrap items-baseline gap-3">
            <span className="font-serif text-[2.75rem] leading-none sm:text-5xl">
              {formatAmount(year.total)}
            </span>
            <span className="text-muted-foreground">signés en {year.year}</span>
          </p>
          <p className="text-[0.8125rem] text-muted-foreground">
            {formatAmount(atStake)} encore en jeu dans le pipeline.
          </p>
        </section>
        <Panel
          title={`Signé par mois, ${year.year}`}
          note="Le mois en cours est en couleur. Survole une barre pour son montant."
        >
          <p className="sr-only">{chartLabel}</p>
          <div
            aria-hidden="true"
            className="grid h-40 grid-cols-12 items-end gap-1 border-b border-foreground sm:gap-2"
          >
            {year.months.map((month) => (
              <div
                key={month.monthIndex}
                title={`${monthShortLabels[month.monthIndex]} ${year.year} : ${month.amount > 0 ? formatAmount(month.amount) : "rien signé"}`}
                className="flex h-full min-w-0 flex-col items-center justify-end gap-1"
              >
                <span className="font-mono text-[0.625rem] whitespace-nowrap sm:text-[0.6875rem]">
                  {labelled(month.monthIndex) && month.amount > 0
                    ? formatAmount(month.amount)
                    : ""}
                </span>
                <span
                  className={cn(
                    "block w-full",
                    heightClass(month.amount, max),
                    month.monthIndex === year.currentMonth
                      ? "bg-chart-1"
                      : "bg-foreground"
                  )}
                />
              </div>
            ))}
          </div>
          <div aria-hidden="true" className="grid grid-cols-12 gap-1 sm:gap-2">
            {year.months.map((month) => (
              <span
                key={month.monthIndex}
                className="text-center text-xs text-muted-foreground"
              >
                <span className="sm:hidden">
                  {monthInitials[month.monthIndex]}
                </span>
                <span className="hidden sm:inline">
                  {monthShortLabels[month.monthIndex]}
                </span>
              </span>
            ))}
          </div>
        </Panel>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
        <StatTile
          label="Moyenne par mois"
          value={formatAmount(year.average)}
          sub={`sur ${plural(year.currentMonth + 1, "mois écoulé", "mois écoulés")}`}
        />
        <StatTile
          label="Meilleur mois"
          value={best ? (monthShortLabels[best.monthIndex] ?? "—") : "—"}
          sub={best ? formatAmount(best.amount) : "aucune signature"}
        />
        <StatTile
          label="Projets signés"
          value={String(year.count)}
          sub={`panier moyen ${formatAmount(year.averageBasket)}`}
        />
        <StatTile
          label="Mois sans signature"
          value={String(year.monthsWithout.length)}
          sub={
            year.monthsWithout
              .map((monthIndex) => monthShortLabels[monthIndex])
              .join(", ") || "aucun"
          }
        />
      </div>
    </div>
  )
}
