import { cn } from "cn"
import type { ReactNode } from "react"

const widthSteps = [
  "w-0",
  "w-[5%]",
  "w-[10%]",
  "w-[15%]",
  "w-[20%]",
  "w-[25%]",
  "w-[30%]",
  "w-[35%]",
  "w-[40%]",
  "w-[45%]",
  "w-[50%]",
  "w-[55%]",
  "w-[60%]",
  "w-[65%]",
  "w-[70%]",
  "w-[75%]",
  "w-[80%]",
  "w-[85%]",
  "w-[90%]",
  "w-[95%]",
  "w-full"
]

const heightSteps = [
  "h-0",
  "h-[4%]",
  "h-[8%]",
  "h-[12%]",
  "h-[16%]",
  "h-[20%]",
  "h-[24%]",
  "h-[28%]",
  "h-[32%]",
  "h-[36%]",
  "h-[40%]",
  "h-[44%]",
  "h-[48%]",
  "h-[52%]",
  "h-[56%]",
  "h-[60%]",
  "h-[64%]",
  "h-[68%]",
  "h-[72%]",
  "h-[76%]",
  "h-[80%]"
]

function step(value: number, max: number): number {
  return max > 0 && value > 0 ? Math.max(1, Math.round((value / max) * 20)) : 0
}

export function widthClass(value: number, max: number): string {
  return widthSteps[step(value, max)] ?? "w-0"
}

export function heightClass(value: number, max: number): string {
  return heightSteps[step(value, max)] ?? "h-0"
}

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

export function BarRow({
  label,
  value,
  tip,
  amount,
  max,
  barClass
}: {
  label: string
  value: string
  tip: string
  amount: number
  max: number
  barClass: string
}) {
  return (
    <div
      title={tip}
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-1 sm:min-h-8 sm:grid-cols-[8.5rem_minmax(4rem,1fr)_auto] sm:py-0"
    >
      <span className="col-span-2 text-[0.8125rem] [overflow-wrap:anywhere] sm:col-span-1">
        {label}
      </span>
      <span aria-hidden="true" className="block h-3 bg-muted">
        <span
          className={cn("block h-full", barClass, widthClass(amount, max))}
        />
      </span>
      <span className="text-right font-mono text-xs whitespace-nowrap sm:text-[0.8125rem]">
        {value}
      </span>
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="py-2 text-[0.8125rem] text-muted-foreground">{children}</p>
  )
}
