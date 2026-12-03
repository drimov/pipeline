import { createServerFn } from "@tanstack/react-start";

import { getDatabase } from "@/data/db";
import { createSqliteExampleRepository } from "@/data/example-repository";
import { createExampleService } from "@/services/example-service";

export const listExamples = createServerFn({ method: "GET" }).handler(() =>
  createExampleService(createSqliteExampleRepository(getDatabase())).list(),
);
