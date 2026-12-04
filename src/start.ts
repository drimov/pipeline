import { createStart } from "@tanstack/react-start"

import { requireSignIn } from "@/services/auth.functions"

export const startInstance = createStart(() => ({
  functionMiddleware: [requireSignIn]
}))
