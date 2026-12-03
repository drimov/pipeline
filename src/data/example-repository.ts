import { asc } from "drizzle-orm";

import { getDatabase, type Database } from "@/data/db";
import { example } from "@/data/schema";

export type Example = typeof example.$inferSelect;

export interface ExampleRepository {
  list(): Promise<Example[]>;
}

export function createExampleRepository(db: Database): ExampleRepository {
  return {
    list: () => db.select().from(example).orderBy(asc(example.id)),
  };
}

export function getExampleRepository() {
  return createExampleRepository(getDatabase());
}
