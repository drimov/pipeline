import type { DatabaseSync } from "node:sqlite";

export type Example = { id: string };

export interface ExampleRepository {
  list(): Promise<Example[]>;
}

export function createSqliteExampleRepository(db: DatabaseSync): ExampleRepository {
  return {
    list: async () =>
      db
        .prepare("SELECT id FROM example ORDER BY id")
        .all()
        .map((row) => ({ id: String(row.id) })),
  };
}
