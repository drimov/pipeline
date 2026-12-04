import { Badge } from "@/components/ui/badge"
import {
  clientSinceLabel,
  reasonLabels,
  stageBadgeVariant,
  stageLabels
} from "@/routes/-components/labels"
import type {
  PersonType,
  RefusalReason,
  Stage
} from "@/services/person.service"

export function TypeBadge({ type }: { type: PersonType }) {
  return (
    <Badge variant={type === "client" ? "client" : "lead"}>
      {type === "client" ? "Client" : "Prospect"}
    </Badge>
  )
}

export function StageBadge({ stage }: { stage: Stage | null }) {
  return stage === null ? (
    <Badge variant="muted">{stageLabels.none}</Badge>
  ) : (
    <Badge variant={stageBadgeVariant[stage]}>{stageLabels[stage]}</Badge>
  )
}

export function ClientSinceBadge({
  clientSince
}: {
  clientSince: string | null
}) {
  return <Badge variant="client">{clientSinceLabel(clientSince)}</Badge>
}

export function RefusedBadge({ reason }: { reason: RefusalReason | null }) {
  return (
    <Badge variant="refused-soft">
      Pas intéressé{reason ? ` · ${reasonLabels[reason]}` : ""}
    </Badge>
  )
}
