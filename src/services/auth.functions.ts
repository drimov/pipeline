import {
  createMiddleware,
  createServerFn,
  createServerOnlyFn
} from "@tanstack/react-start"
import { getRequest, setResponseStatus } from "@tanstack/react-start/server"

import * as AuthService from "@/services/auth.service"
import { run } from "@/services/runtime"

export const getAuthState = createServerFn({ method: "GET" }).handler(() =>
  run(AuthService.authState(getRequest().headers))
)

export const requireSignIn = createMiddleware({ type: "function" }).server(
  async ({ next, serverFnMeta }) => {
    await run(
      AuthService.requireSession(getRequest().headers, serverFnMeta)
    ).catch((error: unknown) => {
      if (
        error instanceof Error &&
        error.message === new AuthService.SignInRequired().message
      )
        setResponseStatus(401)
      throw error
    })
    return next()
  }
)

export const handleAuthRequest = createServerOnlyFn((request: Request) =>
  run(AuthService.handleAuthRequest(request))
)
