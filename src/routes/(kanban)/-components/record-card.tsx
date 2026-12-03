import { Badge } from "@/components/ui/badge"
import type { CrmRecord } from "@/services/record.service"

export function RecordCard({
  record,
  statusLabel
}: {
  record: CrmRecord
  statusLabel: string
}) {
  return (
    <article
      aria-label={`${record.firstName} ${record.lastName}`}
      className="flex flex-col gap-3 border border-border bg-card p-4 text-card-foreground"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <div
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-foreground font-serif italic"
          >
            {record.firstName.charAt(0)}
            {record.lastName.charAt(0)}
          </div>
          <div className="min-w-0">
            <h3 className="text-xl leading-tight">
              {record.firstName} {record.lastName}
            </h3>
            {record.company && (
              <p className="text-xs text-muted-foreground">{record.company}</p>
            )}
          </div>
        </div>
        <Badge variant={record.status}>{statusLabel}</Badge>
      </div>
      <div className="flex flex-col gap-0.5 font-mono text-xs text-muted-foreground">
        <span>{record.email}</span>
        <span>{record.phone}</span>
      </div>
    </article>
  )
}
