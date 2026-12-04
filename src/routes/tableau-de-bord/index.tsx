import { createFileRoute } from "@tanstack/react-router"

import { DashboardScreen } from "@/routes/tableau-de-bord/-components/dashboard-screen"
import { getDashboard } from "@/services/dashboard.functions"
import { dashboardSearchValidator } from "@/services/search.validator"

export const Route = createFileRoute("/tableau-de-bord/")({
  validateSearch: dashboardSearchValidator,
  loader: () => getDashboard(),
  component: DashboardPage
})

function DashboardPage() {
  const dashboard = Route.useLoaderData()
  const { vue = "month" } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <DashboardScreen
      dashboard={dashboard}
      view={vue}
      onViewChange={(next) => void navigate({ search: { vue: next } })}
    />
  )
}
