import { cn } from "cn"
import type { ReactNode } from "react"
import {
  Bar,
  BarChart,
  LabelList,
  Rectangle,
  XAxis,
  YAxis,
  useChartWidth
} from "recharts"

import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from "@/components/ui/chart"
import { useIsPhone } from "@/routes/tableau-de-bord/-components/use-is-phone"

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count > 1 ? many : one}`
}

export function StatTile({
  label,
  value,
  sub,
  danger = false
}: {
  label: string
  value: string
  sub: string
  danger?: boolean
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2 border bg-card p-3.5 sm:p-5">
      <span className="font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase italic lg:text-xs">
        {label}
      </span>
      <span
        className={cn(
          "font-serif text-[1.375rem] leading-tight [overflow-wrap:anywhere] hyphens-auto sm:text-[2.125rem]",
          danger && "text-destructive"
        )}
      >
        {value}
      </span>
      <span className="text-[0.8125rem] text-muted-foreground">{sub}</span>
    </div>
  )
}

export function Panel({
  title,
  note,
  children
}: {
  title: string
  note: string
  children: ReactNode
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3.5 border bg-card p-4 sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-mono text-[11px] font-medium tracking-wider uppercase italic lg:text-xs">
          {title}
        </h2>
        <p className="text-[0.8125rem] text-muted-foreground">{note}</p>
      </div>
      {children}
    </section>
  )
}

export type BarListRow = {
  key: string
  label: string
  value: string
  tip: string
  amount: number
  color: string
}

function ValueTick({
  y,
  payload,
  className
}: {
  y?: number | string
  payload?: { value?: string }
  className?: string
}) {
  const chartWidth = useChartWidth() ?? 0
  return (
    <text
      x={chartWidth}
      y={y}
      dy="0.35em"
      textAnchor="end"
      className={cn(
        "fill-foreground font-mono text-xs sm:text-[0.8125rem]",
        className
      )}
    >
      {payload?.value}
    </text>
  )
}

function LabelTick({
  y,
  payload
}: {
  y?: number | string
  payload?: { value?: string }
}) {
  return (
    <text x={0} y={y} dy="0.35em" className="fill-foreground text-[0.8125rem]">
      {payload?.value}
    </text>
  )
}

function LabelAboveBar({
  x,
  y,
  value
}: {
  x?: number | string
  y?: number | string
  value?: unknown
}) {
  if (typeof value !== "string") return null
  return (
    <text x={x} y={Number(y) - 6} className="fill-foreground text-[0.8125rem]">
      {value}
    </text>
  )
}

export function BarList({ rows }: { rows: BarListRow[] }) {
  const isPhone = useIsPhone()
  const config: ChartConfig = Object.fromEntries(
    rows.map((row) => [row.key, { label: row.label, color: row.color }])
  )
  const top = isPhone ? 6 : 0
  const height = top + rows.length * (isPhone ? 44 : 32)
  return (
    <>
      <ul className="sr-only">
        {rows.map((row) => (
          <li key={row.key}>{row.tip}</li>
        ))}
      </ul>
      <ChartContainer
        aria-hidden="true"
        config={config}
        initialDimension={{ width: 320, height }}
        className="aspect-auto w-full"
        // Recharts needs an explicit height: it follows the number of rows.
        style={{ height }}
      >
        <BarChart
          accessibilityLayer={false}
          data={rows.map((row) => ({
            ...row,
            fill: `var(--color-${row.key})`
          }))}
          layout="vertical"
          margin={{ top, right: 0, bottom: 0, left: 0 }}
          barSize={12}
        >
          <XAxis
            type="number"
            hide
            domain={[0, (dataMax: number) => Math.max(dataMax, 1)]}
          />
          <YAxis
            yAxisId="label"
            type="category"
            dataKey="label"
            hide={isPhone}
            width={148}
            axisLine={false}
            tickLine={false}
            tick={<LabelTick />}
          />
          <YAxis
            yAxisId="value"
            orientation="right"
            type="category"
            dataKey="value"
            width="auto"
            axisLine={false}
            tickLine={false}
            tickSize={0}
            tickMargin={12}
            tick={<ValueTick />}
          />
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
          <Bar
            yAxisId="label"
            dataKey="amount"
            isAnimationActive={false}
            background={{ fill: "var(--color-muted)" }}
            minPointSize={(value) => (value ? 2 : 0)}
            // A custom shape keeps zero bars, so their track and label still show.
            shape={<Rectangle />}
          >
            {isPhone && (
              <LabelList dataKey="label" content={<LabelAboveBar />} />
            )}
          </Bar>
        </BarChart>
      </ChartContainer>
    </>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="py-2 text-[0.8125rem] text-muted-foreground">{children}</p>
  )
}
