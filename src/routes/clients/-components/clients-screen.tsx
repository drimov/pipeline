import { useNavigate } from "@tanstack/react-router"

import { PeopleListScreen } from "@/routes/-components/people-list"
import { ClientSinceBadge } from "@/routes/-components/person-badges"
import type {
  ClientFilter,
  PeopleList,
  PersonDetail
} from "@/services/person.service"

const filters = [
  ["all", "Tous"],
  ["with-project", "Avec projet"],
  ["without-project", "Sans projet"],
  ["archived", "Archivés"]
] as const satisfies readonly (readonly [ClientFilter, string])[]

export function ClientsScreen({
  list,
  person,
  filter,
  query
}: {
  list: PeopleList
  person: PersonDetail | null
  filter: ClientFilter
  query: string
}) {
  const navigate = useNavigate({ from: "/clients/" })
  const setSearch = (changes: { filtre?: ClientFilter; q?: string }) =>
    void navigate({
      replace: true,
      search: (previous) => ({ ...previous, ...changes })
    })

  return (
    <PeopleListScreen
      id="clients"
      title="Clients"
      intro="Les personnes avec qui tu as déjà travaillé. Un nouveau projet les remet dans le pipeline."
      list={list}
      person={person}
      filters={filters}
      filter={filter}
      query={query}
      onFilter={(next) =>
        setSearch({ filtre: next === "all" ? undefined : next })
      }
      onQuery={(q) => setSearch({ q: q || undefined })}
      stageHeading="Projet"
      stateHeading="Client"
      state={(row) => <ClientSinceBadge clientSince={row.clientSince} />}
    />
  )
}
