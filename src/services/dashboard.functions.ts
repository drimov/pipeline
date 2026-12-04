import { createServerFn } from "@tanstack/react-start"

import { getHistoryEntryRepository } from "@/data/history-entry.repository"
import { getPersonRepository } from "@/data/person.repository"
import { getSignatureRepository } from "@/data/signature.repository"
import { createDashboardService } from "@/services/dashboard.service"

export const getDashboard = createServerFn({ method: "GET" }).handler(() =>
  createDashboardService(
    {
      people: getPersonRepository(),
      history: getHistoryEntryRepository(),
      signatures: getSignatureRepository()
    },
    new Date()
  ).getDashboard()
)
