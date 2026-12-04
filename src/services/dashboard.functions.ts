import { createServerFn } from "@tanstack/react-start"

import * as DashboardService from "@/services/dashboard.service"
import { run } from "@/services/runtime"

export const getDashboard = createServerFn({ method: "GET" }).handler(() =>
  run(DashboardService.getDashboard)
)
