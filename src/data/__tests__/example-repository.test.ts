import { describe, expect, it } from "vite-plus/test";

import { openDatabase } from "@/data/db";
import { createExampleRepository } from "@/data/example-repository";
import { example } from "@/data/schema";

describe("ExampleRepository", () => {
  it("renvoie une liste vide sur une base neuve", async () => {
    expect(await createExampleRepository(openDatabase(":memory:")).list()).toEqual([]);
  });

  it("renvoie les lignes enregistrées, triées par id", async () => {
    const db = openDatabase(":memory:");
    await db.insert(example).values([{ id: "b" }, { id: "a" }]);

    expect(await createExampleRepository(db).list()).toEqual([{ id: "a" }, { id: "b" }]);
  });
});
