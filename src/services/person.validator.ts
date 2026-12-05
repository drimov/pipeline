import { DateTime, Option, Schema } from "effect"

import { personTypes, refusalReasons, sources, stages } from "@/data/schema"
import { SearchQuery } from "@/services/search.validator"

const isFilled = Schema.isNonEmpty({ message: "Champ obligatoire" }).abort()

const Required = Schema.Trim.check(isFilled)

const Optional = Schema.optional(Schema.Trim)

const emptyOr = (test: (value: string) => boolean, message: string) =>
  Schema.makeFilter((value: string) => value === "" || test(value), {
    message
  })

// The WHATWG HTML rule browsers apply to type="email", requiring at least one dot in the domain.
const emailPattern =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/

const Email = Schema.optional(
  Schema.Trim.check(
    emptyOr((value) => emailPattern.test(value), "Adresse email invalide")
  )
)

const Phone = Schema.optional(
  Schema.Trim.check(
    emptyOr(
      (value) =>
        /^\+?[\d .-]+$/.test(value) && value.length >= 6 && value.length <= 20,
      "Numéro de téléphone invalide"
    )
  )
)

// A regex alone let 2026-99-99 through, and every read then failed on that date (security audit, December 2026).
const isCalendarDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Option.contains(
    DateTime.make(`${value}T00:00:00Z`).pipe(
      Option.map(DateTime.formatIsoDateUtc)
    ),
    value
  )

const DateString = Schema.Trim.check(
  Schema.makeFilter(isCalendarDate, { message: "Date invalide" })
)

const Month = Schema.optional(
  Schema.Trim.check(
    emptyOr(
      (value) => /^\d{4}-\d{2}$/.test(value) && isCalendarDate(`${value}-01`),
      "Mois invalide"
    )
  )
)

const Time = Schema.optional(
  Schema.Trim.check(
    emptyOr(
      (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value),
      "Heure invalide"
    )
  )
)

const Id = Required

const detailFields = {
  firstName: Required,
  lastName: Required,
  company: Optional,
  phone: Phone,
  email: Email,
  source: Schema.optional(Schema.Literals(sources)),
  referredBy: Optional,
  clientSince: Month
}

type ContactFields = { readonly phone?: string; readonly email?: string }

const hasContact = Schema.makeFilter((value: ContactFields) =>
  value.phone || value.email
    ? undefined
    : {
        path: ["phone"],
        issue: "Indique au moins un téléphone ou un email."
      }
)

const parseOptions = { parseOptions: { errors: "all" } } as const

export const PersonDetailsInput = Schema.Struct({
  id: Id,
  ...detailFields
}).check(hasContact)

export type PersonDetailsInput = typeof PersonDetailsInput.Type

export const personDetailsInputValidator = Schema.toStandardSchemaV1(
  PersonDetailsInput,
  parseOptions
)

export const decodePersonDetailsInput =
  Schema.decodeUnknownSync(PersonDetailsInput)

export const followUpChoices = ["none", "today", "tomorrow", "date"] as const

export const NewPersonInput = Schema.Struct({
  type: Schema.Literals(personTypes),
  ...detailFields,
  followUp: Schema.Literals(followUpChoices),
  followUpDate: Schema.optional(DateString),
  followUpReason: Optional
})
  .check(hasContact)
  .check(
    Schema.makeFilter((value: { followUp: string; followUpDate?: string }) =>
      value.followUp !== "date" || value.followUpDate
        ? undefined
        : {
            path: ["followUpDate"],
            issue: "Choisis une date pour la relance."
          }
    )
  )

export type NewPersonInput = typeof NewPersonInput.Type

export const newPersonInputValidator = Schema.toStandardSchemaV1(
  NewPersonInput,
  parseOptions
)

export const decodeNewPersonInput = Schema.decodeUnknownSync(NewPersonInput)

export const stageChoices = [...stages, "none"] as const

export const SavePersonInput = Schema.Struct({
  id: Id,
  stage: Schema.optional(Schema.Literals(stageChoices)),
  amount: Schema.optional(
    Schema.NullOr(
      Schema.Finite.check(
        Schema.isInt({ message: "Montant entier en euros" }),
        Schema.isGreaterThanOrEqualTo(0, { message: "Montant positif" })
      )
    )
  ),
  about: Optional,
  note: Optional,
  followUpReason: Optional,
  followUpDate: Schema.optional(DateString),
  followUpTime: Time
}).check(
  Schema.makeFilter(
    (value: { followUpReason?: string; followUpDate?: string }) => {
      if (!value.followUpReason && !value.followUpDate) return undefined
      if (!value.followUpReason)
        return { path: ["followUpReason"], issue: "Champ obligatoire" }
      if (!value.followUpDate)
        return { path: ["followUpDate"], issue: "Champ obligatoire" }
      return undefined
    }
  )
)

export type SavePersonInput = typeof SavePersonInput.Type

export const savePersonInputValidator = Schema.toStandardSchemaV1(
  SavePersonInput,
  parseOptions
)

export const decodeSavePersonInput = Schema.decodeUnknownSync(SavePersonInput)

export const PersonIdInput = Schema.Struct({ id: Id })

export const personIdInputValidator = Schema.toStandardSchemaV1(
  PersonIdInput,
  parseOptions
)

export const MoveStageInput = Schema.Struct({
  id: Id,
  stage: Schema.Literals(stages)
})

export type MoveStageInput = typeof MoveStageInput.Type

export const moveStageInputValidator = Schema.toStandardSchemaV1(
  MoveStageInput,
  parseOptions
)

export const DropProjectInput = Schema.Struct({
  id: Id,
  reason: Schema.Literals(refusalReasons)
})

export type DropProjectInput = typeof DropProjectInput.Type

export const dropProjectInputValidator = Schema.toStandardSchemaV1(
  DropProjectInput,
  parseOptions
)

export const SignatureDateInput = Schema.Struct({
  id: Id,
  signedOn: DateString
})

export type SignatureDateInput = typeof SignatureDateInput.Type

export const signatureDateInputValidator = Schema.toStandardSchemaV1(
  SignatureDateInput,
  parseOptions
)

export const DuplicateQueryInput = Schema.Struct({
  excludeId: Optional,
  firstName: Optional,
  lastName: Optional,
  phone: Optional,
  email: Optional
})

export type DuplicateQueryInput = typeof DuplicateQueryInput.Type

export const duplicateQueryInputValidator = Schema.toStandardSchemaV1(
  DuplicateQueryInput,
  parseOptions
)

export const PipelineQuery = Schema.Struct({
  filter: Schema.optional(Schema.Literals(["all", "prospect", "client"])),
  sort: Schema.optional(Schema.Literals(["newest", "oldest"]))
})

export const pipelineQueryValidator = Schema.toStandardSchemaV1(
  PipelineQuery,
  parseOptions
)

export const PeopleQuery = Schema.Struct({
  type: Schema.Literals(personTypes),
  filter: Schema.optional(
    Schema.Literals([
      "all",
      "active",
      "not-interested",
      "with-project",
      "without-project",
      "archived"
    ])
  ),
  query: Schema.optional(SearchQuery)
})

export const peopleQueryValidator = Schema.toStandardSchemaV1(
  PeopleQuery,
  parseOptions
)
