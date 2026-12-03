import { createServerFn } from "@tanstack/react-start";

import { getExampleRepository } from "@/data/example-repository";
import { createExampleService } from "@/services/example-service";

export const listExamples = createServerFn({ method: "GET" }).handler(() =>
  createExampleService(getExampleRepository()).list(),
);
