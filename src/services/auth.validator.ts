import { Schema } from "effect"

const rule = {
  message:
    "AUTH_PASSWORD doit faire au moins 8 caractères, avec une minuscule, une majuscule, un chiffre et un caractère spécial"
}

export const AuthPassword = Schema.String.check(
  Schema.isMinLength(8, rule),
  Schema.isPattern(/[a-z]/, rule),
  Schema.isPattern(/[A-Z]/, rule),
  Schema.isPattern(/\d/, rule),
  Schema.isPattern(/[^A-Za-z0-9]/, rule)
)
