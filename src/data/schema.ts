import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const example = sqliteTable("example", {
  id: text().primaryKey(),
});

export const recordStatuses = ["prospect", "contact", "negotiation", "won"] as const;

export const records = sqliteTable("records", {
  id: text()
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  firstName: text().notNull(),
  lastName: text().notNull(),
  email: text().notNull(),
  phone: text().notNull(),
  company: text(),
  status: text({ enum: recordStatuses }).notNull(),
  createdAt: integer({ mode: "timestamp_ms" }).notNull(),
});
