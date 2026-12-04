import { Schema } from "effect"

import { stages } from "@/data/person.repository"

const person = Schema.optional(Schema.String)

export const prospectFilters = [
  "all",
  "active",
  "not-interested",
  "archived"
] as const
export const clientFilters = [
  "all",
  "with-project",
  "without-project",
  "archived"
] as const
export const pipelineFilters = ["all", "prospect", "client"] as const
export const pipelineSorts = ["newest", "oldest"] as const
export const dashboardViews = ["month", "sources", "year"] as const

export const todaySearchValidator = Schema.toStandardSchemaV1(
  Schema.Struct({ personne: person })
)

export const prospectsSearchValidator = Schema.toStandardSchemaV1(
  Schema.Struct({
    personne: person,
    filtre: Schema.optional(Schema.Literals(prospectFilters)),
    q: Schema.optional(Schema.String)
  })
)

export const clientsSearchValidator = Schema.toStandardSchemaV1(
  Schema.Struct({
    personne: person,
    filtre: Schema.optional(Schema.Literals(clientFilters)),
    q: Schema.optional(Schema.String)
  })
)

export const pipelineSearchValidator = Schema.toStandardSchemaV1(
  Schema.Struct({
    filtre: Schema.optional(Schema.Literals(pipelineFilters)),
    tri: Schema.optional(Schema.Literals(pipelineSorts)),
    etape: Schema.optional(Schema.Literals(stages))
  })
)

export const dashboardSearchValidator = Schema.toStandardSchemaV1(
  Schema.Struct({ vue: Schema.optional(Schema.Literals(dashboardViews)) })
)
