import { cn } from "cn"

import { statusDot } from "@/routes/(kanban)/-components/status-styles"
import type { Board } from "@/services/record.service"

export function StatusSummary({ board }: { board: Board }) {
  return (
    <section
      aria-labelledby="status-summary"
      className="flex flex-col gap-2 border-t border-sidebar-border pt-5"
    >
      <h2
        id="status-summary"
        className="px-3 font-mono text-xs font-medium tracking-[0.08em] text-muted-foreground uppercase not-italic"
      >
        Par statut
      </h2>
      <ul className="flex flex-col">
        {board.map(({ status, label, records }) => (
          <li
            key={status}
            aria-label={`${label} : ${records.length} ${records.length > 1 ? "fiches" : "fiche"}`}
            className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs"
          >
            <span className="flex items-center gap-2.5">
              <span
                aria-hidden
                className={cn("size-2 rounded-full", statusDot[status])}
              />
              {label}
            </span>
            <span className="font-mono text-muted-foreground">
              {String(records.length).padStart(2, "0")}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
