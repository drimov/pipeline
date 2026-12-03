import { describe, expect, it } from "vite-plus/test";

import { openDatabase } from "@/data/db";
import { createSqliteExampleRepository } from "@/data/example-repository";

describe("ExampleRepository (SQLite)", () => {
  it("renvoie une liste vide sur une base neuve", async () => {
    const repository = createSqliteExampleRepository(openDatabase(":memory:"));

    expect(await repository.list()).toEqual([]);
  });

  it("renvoie les lignes enregistrées", async () => {
    const db = openDatabase(":memory:");
    db.exec("INSERT INTO example (id) VALUES ('a'), ('b')");

    expect(await createSqliteExampleRepository(db).list()).toEqual([{ id: "a" }, { id: "b" }]);
  });
});
