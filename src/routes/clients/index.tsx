import { createFileRoute } from "@tanstack/react-router"

import { ClientsScreen } from "@/routes/clients/-components/clients-screen"
import { getPerson, listPeople } from "@/services/person.functions"
import { clientsSearchValidator } from "@/services/search.validator"

export const Route = createFileRoute("/clients/")({
  validateSearch: clientsSearchValidator,
  loaderDeps: ({ search }) => ({
    filter: search.filtre ?? "all",
    query: search.q ?? "",
    personId: search.personne ?? null
  }),
  loader: async ({ deps }) => {
    const [list, person] = await Promise.all([
      listPeople({
        data: { type: "client", filter: deps.filter, query: deps.query }
      }),
      deps.personId ? getPerson({ data: { id: deps.personId } }) : null
    ])
    return { list, person, filter: deps.filter, query: deps.query }
  },
  component: ClientsPage
})

function ClientsPage() {
  const { list, person, filter, query } = Route.useLoaderData()
  return (
    <ClientsScreen list={list} person={person} filter={filter} query={query} />
  )
}
