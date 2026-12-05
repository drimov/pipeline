import { createCsrfMiddleware, createStart } from "@tanstack/react-start"

import { requireSignIn } from "@/services/auth.functions"

export const startInstance = createStart(() => ({
  // Declaring a start instance drops TanStack Start's default CSRF middleware: it is restored here (security audit, December 2026).
  requestMiddleware: [
    createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" })
  ],
  functionMiddleware: [requireSignIn]
}))
