import { Schema } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { createInMemoryRecordRepository } from "@/data/record-repository-fake";
import { RecordInput, createRecordService } from "@/services/record-service";

const now = new Date("2026-12-03T10:00:00Z");

const complete = {
  firstName: "Ana",
  lastName: "Durand",
  email: "ana@exemple.fr",
  phone: "0601020304",
  company: "Atelier Durand",
};

const validator = Schema.toStandardSchemaV1(RecordInput, { parseOptions: { errors: "all" } });

function validate(input: unknown) {
  const result = validator["~standard"].validate(input);
  if (result instanceof Promise) throw new Error("Validation asynchrone inattendue");
  return result;
}

function decode(input: unknown) {
  return Schema.decodeUnknownSync(RecordInput)(input);
}

describe("RecordInput", () => {
  it("accepte une fiche complète et retire les espaces superflus", () => {
    expect(decode({ ...complete, firstName: "  Ana " })).toEqual(complete);
  });

  it.each(["firstName", "lastName", "email", "phone"])(
    "rejette la fiche et désigne le champ %s quand il est vide ou blanc",
    (field) => {
      for (const value of ["", "   "]) {
        expect(validate({ ...complete, [field]: value }).issues).toEqual([
          { path: [field], message: "Champ obligatoire" },
        ]);
      }
    },
  );

  it("désigne tous les champs manquants à la fois", () => {
    const paths = validate({ ...complete, email: "", phone: "" }).issues?.map(({ path }) => path);

    expect(paths).toEqual([["email"], ["phone"]]);
  });

  it("accepte une fiche sans entreprise", () => {
    const { company: _, ...withoutCompany } = complete;

    expect(validate(withoutCompany).issues).toBeUndefined();
    expect(validate({ ...complete, company: "" }).issues).toBeUndefined();
  });
});

describe("RecordService", () => {
  it("renvoie les quatre colonnes vides sur un kanban vide", async () => {
    const board = await createRecordService(createInMemoryRecordRepository(), now).getBoard();

    expect(board).toEqual([
      { status: "prospect", label: "Prospect", records: [] },
      { status: "contact", label: "Contact", records: [] },
      { status: "negotiation", label: "Négociation", records: [] },
      { status: "won", label: "Gagné", records: [] },
    ]);
  });

  it("place une fiche complète créée dans la colonne Prospect", async () => {
    const service = createRecordService(createInMemoryRecordRepository(), now);

    const created = await service.create(decode(complete));
    const board = await service.getBoard();

    expect(created).toEqual({
      ...complete,
      id: expect.any(String),
      status: "prospect",
      createdAt: now,
    });
    expect(board.map(({ records }) => records)).toEqual([[created], [], [], []]);
  });

  it("crée une fiche sans entreprise avec une entreprise nulle", async () => {
    const service = createRecordService(createInMemoryRecordRepository(), now);
    const { company: _, ...withoutCompany } = complete;

    expect((await service.create(decode(withoutCompany))).company).toBeNull();
    expect((await service.create(decode({ ...complete, company: " " }))).company).toBeNull();
    expect((await service.getBoard())[0]?.records).toHaveLength(2);
  });
});
