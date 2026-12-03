import { Schema } from "effect";

import type { CrmRecord, RecordRepository, RecordStatus } from "@/data/record-repository";

export type { CrmRecord, RecordStatus };

const Required = Schema.Trim.check(Schema.isNonEmpty({ message: "Champ obligatoire" }));

export const RecordInput = Schema.Struct({
  firstName: Required,
  lastName: Required,
  email: Required,
  phone: Required,
  company: Schema.optional(Schema.Trim),
});

export type RecordInput = typeof RecordInput.Type;

const columns: ReadonlyArray<{ status: RecordStatus; label: string }> = [
  { status: "prospect", label: "Prospect" },
  { status: "contact", label: "Contact" },
  { status: "negotiation", label: "Négociation" },
  { status: "won", label: "Gagné" },
];

export type Board = Array<{ status: RecordStatus; label: string; records: CrmRecord[] }>;

export function createRecordService(repository: RecordRepository, now: Date) {
  return {
    create: (input: RecordInput): Promise<CrmRecord> =>
      repository.create({
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
        company: input.company || null,
        status: "prospect",
        createdAt: now,
      }),
    getBoard: async (): Promise<Board> => {
      const all = await repository.list();
      return columns.map(({ status, label }) => ({
        status,
        label,
        records: all.filter((record) => record.status === status),
      }));
    },
  };
}
