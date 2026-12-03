import { describe, expect, it } from "vite-plus/test";

import type { ExampleRepository } from "@/data/example-repository";
import { createExampleService } from "@/services/example-service";

describe("ExampleService", () => {
  it("renvoie ce que fournit le repository", async () => {
    const repository: ExampleRepository = { list: async () => [{ id: "a" }] };

    expect(await createExampleService(repository).list()).toEqual([{ id: "a" }]);
  });
});
