import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vite-plus/test";

import { openDatabase } from "@/data/db";
import { createRecordRepository, type NewCrmRecord } from "@/data/record-repository";
import { createInMemoryRecordRepository } from "@/data/record-repository-fake";

const ana: NewCrmRecord = {
  firstName: "Ana",
  lastName: "Durand",
  email: "ana@exemple.fr",
  phone: "0601020304",
  company: "Atelier Durand",
  status: "prospect",
  createdAt: new Date("2026-12-03T10:00:00Z"),
};

describe.each([
  ["en mémoire", () => createInMemoryRecordRepository()],
  ["Drizzle", () => createRecordRepository(openDatabase(":memory:"))],
])("RecordRepository (%s)", (_, createRepository) => {
  it("renvoie une liste vide sur une base neuve", async () => {
    expect(await createRepository().list()).toEqual([]);
  });

  it("renvoie la fiche créée avec un id, entreprise comprise", async () => {
    const repository = createRepository();

    const created = await repository.create(ana);

    expect(created).toEqual({ ...ana, id: expect.any(String) });
    expect(await repository.list()).toEqual([created]);
  });

  it("accepte une fiche sans entreprise", async () => {
    const repository = createRepository();

    const created = await repository.create({ ...ana, company: null });

    expect(created.company).toBeNull();
    expect(await repository.list()).toEqual([created]);
  });
});

describe("RecordRepository (Drizzle, fichier)", () => {
  it("relit la fiche après réouverture de la base", async () => {
    const folder = mkdtempSync(join(tmpdir(), "pipeline-"));
    const path = join(folder, "test.db");
    try {
      const first = openDatabase(path);
      const created = await createRecordRepository(first).create(ana);
      first.$client.close();

      const second = openDatabase(path);
      expect(await createRecordRepository(second).list()).toEqual([created]);
      second.$client.close();
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
