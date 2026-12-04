import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { MonthView } from "@/routes/tableau-de-bord/-components/month-view"
import { SourcesView } from "@/routes/tableau-de-bord/-components/sources-view"
import { YearView } from "@/routes/tableau-de-bord/-components/year-view"
import type { Dashboard } from "@/services/dashboard.service"
import { dashboardViews } from "@/services/search.validator"

export type DashboardView = (typeof dashboardViews)[number]

const viewLabels: Record<DashboardView, string> = {
  month: "Le mois",
  sources: "Ce qui marche",
  year: "L’année"
}

const viewIntros: Record<DashboardView, string> = {
  month:
    "Le point du lundi : combien tu as signé, combien est en jeu, ce qui est en retard.",
  sources:
    "Où prospecter : quelles sources rapportent, et pourquoi tu perds. Utilise la source et le motif saisis sur chaque fiche.",
  year: "Ton chiffre d’affaires mois par mois : régularité, mois creux, meilleur mois."
}

const isView = (value: string | undefined): value is DashboardView =>
  dashboardViews.some((view) => view === value)

function monthTitle(year: string, monthIndex: number): string {
  const label = new Date(Number(year), monthIndex, 1).toLocaleDateString(
    "fr-FR",
    { month: "long", year: "numeric" }
  )
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function DashboardScreen({
  dashboard,
  view,
  onViewChange
}: {
  dashboard: Dashboard
  view: DashboardView
  onViewChange: (view: DashboardView) => void
}) {
  const { year } = dashboard
  return (
    <section
      aria-labelledby="dashboard-title"
      className="flex w-full min-w-0 flex-col gap-6"
    >
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-2xl flex-col gap-2.5">
          <span className="font-mono text-xs tracking-[0.08em] text-muted-foreground uppercase">
            {monthTitle(year.year, year.currentMonth)}
          </span>
          <h1 id="dashboard-title" className="text-4xl sm:text-5xl">
            Tableau de bord
          </h1>
          <p className="text-muted-foreground">{viewIntros[view]}</p>
        </div>
        <ToggleGroup
          aria-label="Vue du tableau de bord"
          variant="outline"
          spacing={0}
          value={[view]}
          onValueChange={(value: string[]) => {
            const next = value[0]
            if (isView(next)) onViewChange(next)
          }}
          className="w-full sm:w-fit"
        >
          {dashboardViews.map((option) => (
            <ToggleGroupItem
              key={option}
              value={option}
              className="h-10 flex-1 px-3.5 sm:flex-none"
            >
              {viewLabels[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </header>
      {view === "month" && (
        <MonthView month={dashboard.month} year={year.year} />
      )}
      {view === "sources" && (
        <SourcesView sources={dashboard.sources} year={year.year} />
      )}
      {view === "year" && (
        <YearView year={year} atStake={dashboard.month.atStake.amount} />
      )}
    </section>
  )
}
