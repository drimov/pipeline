import {
  createMiddleware,
  createServerFn,
  createServerOnlyFn
} from "@tanstack/react-start"
import { getRequest, setResponseStatus } from "@tanstack/react-start/server"
import { Effect } from "effect"

import * as AuthService from "@/services/auth.service"
import { run } from "@/services/runtime"

export const getAuthState = createServerFn({ method: "GET" }).handler(() =>
  run(AuthService.authState(getRequest().headers))
)

export const requireSignIn = createMiddleware({ type: "function" }).server(
  async ({ next, serverFnMeta }) => {
    await run(
      AuthService.requireSession(getRequest().headers, serverFnMeta).pipe(
        Effect.tapErrorTag("SignInRequired", () =>
          Effect.sync(() => setResponseStatus(401))
        )
      )
    )
    return next()
  }
)

export const handleAuthRequest = createServerOnlyFn((request: Request) =>
  run(AuthService.handleAuthRequest(request))
)
