import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core"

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
