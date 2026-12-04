import { Schema } from "effect"

const isFilled = Schema.isNonEmpty({ message: "Champ obligatoire" }).abort()

export const SignInInput = Schema.Struct({
  email: Schema.Trim.check(isFilled),
  password: Schema.String.check(isFilled)
})

export type SignInInput = typeof SignInInput.Type

export const signInInputValidator = Schema.toStandardSchemaV1(SignInInput, {
  parseOptions: { errors: "all" }
})

export const decodeSignInInput = Schema.decodeUnknownSync(SignInInput)
