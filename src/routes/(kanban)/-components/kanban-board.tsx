import { cn } from "cn";

import { RecordCard } from "@/routes/(kanban)/-components/record-card";
import { statusRule } from "@/routes/(kanban)/-components/status-styles";
import type { Board } from "@/services/record-service";

export function KanbanBoard({ board }: { board: Board }) {
  return (
    <div className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-4">
      {board.map((column) => (
        <section
          key={column.status}
          aria-labelledby={`column-${column.status}`}
          className={cn(
            "flex min-w-0 flex-col gap-4 border-t-[3px] pt-3",
            statusRule[column.status],
          )}
        >
          <div className="flex min-h-10 items-baseline justify-between gap-2">
            <h2 id={`column-${column.status}`} className="text-2xl">
              {column.label}
            </h2>
            <span className="font-mono text-xs text-muted-foreground">
              {String(column.records.length).padStart(2, "0")}
            </span>
          </div>
          {column.records.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucune fiche</p>
          ) : (
            <ul className="flex flex-col gap-4">
              {column.records.map((record) => (
                <li key={record.id}>
                  <RecordCard record={record} statusLabel={column.label} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
