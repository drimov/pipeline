import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts"

import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from "@/components/ui/chart"
import {
  formatAmount,
  monthInitials,
  monthShortLabels
} from "@/routes/-components/labels"
import {
  Panel,
  StatTile,
  plural
} from "@/routes/tableau-de-bord/-components/dashboard-parts"
import { useIsPhone } from "@/routes/tableau-de-bord/-components/use-is-phone"
import type { Dashboard } from "@/services/dashboard.service"

const monthConfig = {
  month: { label: "Mois", color: "var(--foreground)" },
  current: { label: "Mois en cours", color: "var(--chart-1)" }
} satisfies ChartConfig

function DirectLabel({
  x,
  y,
  width,
  value
}: {
  x?: number | string
  y?: number | string
  width?: number | string
  value?: unknown
}) {
  if (typeof value !== "string" || !value) return null
  return (
    <text
      x={Number(x) + Number(width) / 2}
      y={Number(y) - 4}
      textAnchor="middle"
      className="fill-foreground font-mono text-[0.625rem] sm:text-[0.6875rem]"
    >
      {value}
    </text>
  )
}

function MonthChart({ year }: { year: Dashboard["year"] }) {
  const isPhone = useIsPhone()
  const best = year.bestMonth
  const data = year.months.map((month) => {
    const labelled =
      month.monthIndex === year.currentMonth ||
      month.monthIndex === best?.monthIndex
    return {
      month: isPhone
        ? monthInitials[month.monthIndex]
        : monthShortLabels[month.monthIndex],
      amount: month.amount,
      direct: labelled && month.amount > 0 ? formatAmount(month.amount) : "",
      tip: `${monthShortLabels[month.monthIndex]} ${year.year} : ${month.amount > 0 ? formatAmount(month.amount) : "rien signé"}`,
      fill:
        month.monthIndex === year.currentMonth
          ? "var(--color-current)"
          : "var(--color-month)"
    }
  })
  return (
    <ChartContainer
      aria-hidden="true"
      config={monthConfig}
      initialDimension={{ width: 320, height: 184 }}
      className="aspect-auto h-46 w-full"
    >
      <BarChart
        accessibilityLayer={false}
        data={data}
        margin={{ top: 18, right: 0, bottom: 0, left: 0 }}
        barCategoryGap={isPhone ? 2 : 4}
      >
        <XAxis
          dataKey="month"
          interval={0}
          tickLine={false}
          tick={{ className: "fill-muted-foreground" }}
          axisLine={{ stroke: "var(--color-foreground)" }}
        />
        <YAxis hide domain={[0, (dataMax: number) => Math.max(dataMax, 1)]} />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              hideLabel
              hideIndicator
              formatter={(_value, _name, item) => item.payload.tip}
            />
          }
        />
        <Bar dataKey="amount" isAnimationActive={false}>
          <LabelList dataKey="direct" content={<DirectLabel />} />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}

export function YearView({
  year,
  atStake
}: {
  year: Dashboard["year"]
  atStake: number
}) {
  const best = year.bestMonth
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
          <MonthChart year={year} />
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
