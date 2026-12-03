import { describe, expect, it } from "vite-plus/test";

import { openDatabase } from "@/data/db";
import { createSqliteExampleRepository } from "@/data/example-repository";
import { createExampleService } from "@/services/example-service";

describe("ExampleService", () => {
  it("renvoie ce que fournit le repository", async () => {
    const db = openDatabase(":memory:");
    db.exec("INSERT INTO example (id) VALUES ('a')");

    const service = createExampleService(createSqliteExampleRepository(db));

    expect(await service.list()).toEqual([{ id: "a" }]);
  });
});
