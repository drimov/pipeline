import { cn } from "cn"

import { Progress } from "@/components/ui/progress"
import { TodayRow, todayColumns } from "@/routes/(today)/-components/today-row"
import { formatLongDay } from "@/routes/-components/labels"
import { PersonPanelSlot } from "@/routes/-components/person-panel"
import type {
  PersonDetail,
  Today,
  TodayRow as Row
} from "@/services/person.service"

function Group({
  id,
  label,
  rows,
  tone,
  selectedId
}: {
  id: string
  label: string
  rows: Row[]
  tone: string
  selectedId: string | null
}) {
  if (rows.length === 0) return null
  return (
    <section aria-labelledby={id} className="flex flex-col">
      <div
        className={cn(
          "mb-2 font-mono text-[11px] font-medium tracking-wider uppercase italic lg:text-xs @xl:px-2",
          todayColumns
        )}
      >
        <h2 id={id} className={cn("font-mono", tone)}>
          {label} · {rows.length}
        </h2>
        <span aria-hidden className="hidden text-muted-foreground @xl:block">
          Type
        </span>
        <span aria-hidden className="hidden text-muted-foreground @xl:block">
          Étape
        </span>
        <span aria-hidden className="hidden text-muted-foreground @2xl:block">
          Relance
        </span>
      </div>
      <ul className="border-t">
        {rows.map((row) => (
          <TodayRow key={row.id} row={row} selected={row.id === selectedId} />
        ))}
      </ul>
    </section>
  )
}

export function TodayScreen({
  today,
  person
}: {
  today: Today
  person: PersonDetail | null
}) {
  const remaining = today.total - today.done

  return (
    <div className="flex flex-wrap items-start gap-10">
      <section
        aria-labelledby="today-title"
        className="@container flex min-w-0 flex-[3_1_32rem] flex-col gap-7"
      >
        <header className="flex flex-col gap-2.5">
          <span className="font-mono text-xs tracking-wider text-muted-foreground uppercase">
            {formatLongDay(today.today)}
          </span>
          <h1
            id="today-title"
            className="text-4xl leading-tight italic sm:text-5xl"
          >
            Qui appeler aujourd’hui
          </h1>
          {today.total > 0 && (
            <>
              <p className="text-muted-foreground">
                {remaining} personnes restantes, dont {today.overdueRemaining}{" "}
                en retard. Fais ta liste de haut en bas.
              </p>
              <Progress
                className="sr-only"
                aria-label="Progression de la journée"
                value={today.done}
                max={today.total}
              />
              <div aria-hidden className="mt-2 flex gap-1">
                {Array.from({ length: today.total }, (_, index) => (
                  <span
                    key={index}
                    className={cn(
                      "h-1.5 flex-1",
                      index < today.done ? "bg-chart-1" : "bg-border"
                    )}
                  />
                ))}
              </div>
            </>
          )}
        </header>

        {today.total === 0 ? (
          <p className="border-t py-8 font-serif text-2xl italic">
            Personne à appeler. Belle journée.
          </p>
        ) : (
          <>
            <Group
              id="group-overdue"
              label="En retard"
              rows={today.overdue}
              tone="text-destructive"
              selectedId={person?.id ?? null}
            />
            <Group
              id="group-today"
              label="Aujourd’hui"
              rows={today.dueToday}
              tone="text-muted-foreground"
              selectedId={person?.id ?? null}
            />
          </>
        )}
      </section>
      <PersonPanelSlot person={person} />
    </div>
  )
}
