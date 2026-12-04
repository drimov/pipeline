import { createFileRoute } from "@tanstack/react-router"

import { ProspectsScreen } from "@/routes/prospects/-components/prospects-screen"
import { getPerson, listPeople } from "@/services/person.functions"
import { prospectsSearchValidator } from "@/services/search.validator"

export const Route = createFileRoute("/prospects/")({
  validateSearch: prospectsSearchValidator,
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const [list, person] = await Promise.all([
      listPeople({
        data: { type: "prospect", filter: deps.filtre, query: deps.q }
      }),
      deps.personne ? getPerson({ data: { id: deps.personne } }) : null
    ])
    return { list, person }
  },
  component: ProspectsPage
})

function ProspectsPage() {
  const { list, person } = Route.useLoaderData()
  const { filtre = "all", q = "" } = Route.useSearch()
  return (
    <ProspectsScreen list={list} person={person} filter={filtre} query={q} />
  )
}
