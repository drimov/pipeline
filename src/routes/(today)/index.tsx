import { createFileRoute } from "@tanstack/react-router"

import { TodayScreen } from "@/routes/(today)/-components/today-screen"
import { getPerson, getToday } from "@/services/person.functions"
import { todaySearchValidator } from "@/services/search.validator"

export const Route = createFileRoute("/(today)/")({
  validateSearch: todaySearchValidator,
  loaderDeps: ({ search }) => ({ personne: search.personne }),
  loader: async ({ deps }) => ({
    today: await getToday(),
    person: deps.personne
      ? await getPerson({ data: { id: deps.personne } })
      : null
  }),
  component: TodayPage
})

function TodayPage() {
  const { today, person } = Route.useLoaderData()
  return <TodayScreen today={today} person={person} />
}
