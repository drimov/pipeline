import { createServerFn } from "@tanstack/react-start"

import { signInInputValidator } from "@/services/session.validator"

// Mockup: any filled email and password signs in; the authentication lot replaces this.
export const signIn = createServerFn({ method: "POST" })
  .validator(signInInputValidator)
  .handler(() => ({ signedIn: true }))
