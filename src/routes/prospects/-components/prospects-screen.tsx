import { useNavigate } from "@tanstack/react-router"

import { Badge } from "@/components/ui/badge"
import { PeopleListScreen } from "@/routes/-components/people-list"
import { RefusedBadge } from "@/routes/-components/person-badges"
import type {
  PeopleList,
  PersonDetail,
  PersonSummary,
  ProspectFilter
} from "@/services/person.service"

const filters = [
  ["all", "Tous"],
  ["active", "En cours"],
  ["not-interested", "Pas intéressés"],
  ["archived", "Archivés"]
] as const satisfies readonly (readonly [ProspectFilter, string])[]

function StateBadge({ row }: { row: PersonSummary }) {
  if (row.archived) return <Badge variant="muted">Archivé</Badge>
  if (row.refused) return <RefusedBadge reason={row.refusalReason} />
  return <Badge variant="lead-soft">En cours</Badge>
}

export function ProspectsScreen({
  list,
  person,
  filter,
  query
}: {
  list: PeopleList
  person: PersonDetail | null
  filter: ProspectFilter
  query: string
}) {
  const navigate = useNavigate({ from: "/prospects/" })
  const setSearch = (changes: { filtre?: ProspectFilter; q?: string }) =>
    void navigate({
      replace: true,
      search: (previous) => ({ ...previous, ...changes })
    })

  return (
    <PeopleListScreen
      id="prospects"
      title="Prospects"
      intro="Les personnes avec qui tu n’as pas encore travaillé."
      list={list}
      person={person}
      filters={filters}
      filter={filter}
      query={query}
      onFilter={(next) =>
        setSearch({ filtre: next === "all" ? undefined : next })
      }
      onQuery={(q) => setSearch({ q: q || undefined })}
      stageHeading="Étape"
      stateHeading="État"
      state={(row) => <StateBadge row={row} />}
    />
  )
}
