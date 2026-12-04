import { useRouter } from "@tanstack/react-router"
import { cn } from "cn"
import type { MouseEvent } from "react"
import { toast } from "sonner"

import { Button, buttonVariants } from "@/components/ui/button"
import { followUpWhen } from "@/routes/-components/labels"
import { StageBadge, TypeBadge } from "@/routes/-components/person-badges"
import { usePersonNavigation } from "@/routes/-components/person-panel"
import { markDone, postpone, undoDone } from "@/services/person.functions"
import type { TodayRow as Row } from "@/services/person.service"

function initials(name: string): string {
  return name
    .split(" ")
    .map((word) => word.charAt(0))
    .join("")
}

export const todayColumns =
  "@xl:grid @xl:grid-cols-[minmax(0,1fr)_5.5rem_9.5rem] @xl:gap-x-4 @2xl:grid-cols-[minmax(0,1fr)_5.5rem_9.5rem_7.5rem] @4xl:grid-cols-[minmax(0,1fr)_5.5rem_9.5rem_7.5rem_15.5rem]"

export function TodayRow({ row, selected }: { row: Row; selected: boolean }) {
  const router = useRouter()
  const { open } = usePersonNavigation()
  const done = row.followUp.status === "done"

  const act =
    (action: typeof markDone, message: string) => (event: MouseEvent) => {
      event.stopPropagation()
      void action({ data: { id: row.id } })
        .then(() => router.invalidate())
        .then(() => toast.success(message))
        .catch((error: unknown) =>
          toast.error(error instanceof Error ? error.message : String(error))
        )
    }

  return (
    <li
      aria-label={row.name}
      className={cn(
        "relative flex flex-wrap items-center gap-x-4 gap-y-3 border-b px-2 py-3.5 hover:bg-muted",
        todayColumns,
        selected && "bg-accent",
        done && "opacity-45"
      )}
    >
      <Button
        variant="ghost"
        onClick={() => void open(row.id)}
        className="h-auto min-w-0 flex-[1_1_18rem] justify-start gap-3.5 rounded-none p-0 text-left font-normal whitespace-normal after:absolute after:inset-0 hover:bg-transparent sm:h-auto"
      >
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-full border border-foreground font-serif italic"
        >
          {initials(row.name)}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="font-serif text-xl leading-tight">
            {row.name}{" "}
            {row.company && (
              <span className="font-sans text-xs text-muted-foreground">
                {row.company}
              </span>
            )}
          </span>
          <span className="text-sm">{row.followUp.reason}</span>
        </span>
      </Button>
      <span className="flex items-center gap-1.5 @xl:contents">
        <span className="flex">
          <TypeBadge type={row.type} />
        </span>
        <span className="flex">
          {row.stage ? (
            <StageBadge stage={row.stage} />
          ) : (
            <span
              aria-hidden
              className="hidden text-muted-foreground @xl:inline"
            >
              —
            </span>
          )}
        </span>
      </span>
      <span
        className={cn(
          "w-28 font-mono text-xs @xl:w-auto",
          row.followUp.status === "overdue"
            ? "text-destructive"
            : "text-muted-foreground"
        )}
      >
        {followUpWhen(row.followUp)}
      </span>
      <span className="relative z-10 flex flex-wrap gap-1.5 @xl:col-span-2 @xl:justify-end @2xl:col-span-full @2xl:justify-start @4xl:col-span-1 @4xl:justify-end">
        {row.phone && (
          <a
            href={`tel:${row.phone.replace(/\s/g, "")}`}
            aria-label={`Appeler ${row.name}`}
            onClick={(event) => event.stopPropagation()}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Appeler
          </a>
        )}
        {done ? (
          <Button
            size="sm"
            onClick={act(undoDone, `${row.name} : remis à faire`)}
          >
            Fait ✓
          </Button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={act(
              markDone,
              `${row.name} : appel fait, relance clôturée`
            )}
          >
            Fait
          </Button>
        )}
        {row.canPostpone && (
          <Button
            size="sm"
            variant="outline"
            onClick={act(postpone, `${row.name} reporté à demain`)}
          >
            Demain
          </Button>
        )}
      </span>
    </li>
  )
}
