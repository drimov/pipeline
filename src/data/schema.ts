import { sql } from "drizzle-orm"
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core"

export const personTypes = ["prospect", "client"] as const

export const stages = [
  "to-contact",
  "in-discussion",
  "negotiation",
  "signed"
] as const

export const sources = [
  "linkedin",
  "referral",
  "trade-show",
  "website",
  "word-of-mouth",
  "other"
] as const

export const refusalReasons = [
  "price",
  "timing",
  "competitor",
  "no-need",
  "no-answer",
  "other"
] as const

export const historyKinds = [
  "created",
  "note",
  "stage",
  "signed",
  "finished",
  "refused",
  "abandoned",
  "call-done",
  "archived",
  "restored",
  "edited"
] as const

export const people = sqliteTable("people", {
  id: text()
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  type: text({ enum: personTypes }).notNull(),
  firstName: text().notNull(),
  lastName: text().notNull(),
  company: text(),
  phone: text(),
  email: text(),
  source: text({ enum: sources }),
  referredBy: text(),
  about: text(),
  clientSince: text(),
  stage: text({ enum: stages }),
  amount: integer(),
  refusalReason: text({ enum: refusalReasons }),
  refusedOn: text(),
  followUpReason: text(),
  followUpDate: text(),
  followUpTime: text(),
  followUpDoneOn: text(),
  archivedAt: text(),
  createdAt: integer({ mode: "timestamp_ms" }).notNull()
})

export const historyEntries = sqliteTable("history_entries", {
  id: text()
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  personId: text()
    .notNull()
    .references(() => people.id, { onDelete: "cascade" }),
  date: text().notNull(),
  kind: text({ enum: historyKinds }).notNull(),
  text: text().notNull(),
  reason: text({ enum: refusalReasons })
})

export const signatures = sqliteTable("signatures", {
  id: text()
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  personId: text()
    .notNull()
    .references(() => people.id, { onDelete: "cascade" }),
  signedOn: text().notNull(),
  amount: integer(),
  source: text({ enum: sources })
})

// Better Auth's tables, from its Drizzle schema generator (relations left out: the adapter runs without joins).
const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull()

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" })
    .default(false)
    .notNull(),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .$onUpdate(() => new Date())
    .notNull()
})

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" })
  },
  (table) => [index("session_userId_idx").on(table.userId)]
)

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", {
      mode: "timestamp_ms"
    }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", {
      mode: "timestamp_ms"
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .$onUpdate(() => new Date())
      .notNull()
  },
  (table) => [index("account_userId_idx").on(table.userId)]
)

export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .$onUpdate(() => new Date())
      .notNull()
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)]
)
