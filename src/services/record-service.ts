import { Schema } from "effect";

import type { CrmRecord, RecordRepository, RecordStatus } from "@/data/record-repository";

export type { CrmRecord, RecordStatus };

const isFilled = Schema.isNonEmpty({ message: "Champ obligatoire" }).abort();

const Name = Schema.Trim.check(
  isFilled,
  Schema.isMinLength(3, { message: "3 caractères minimum" }),
);

// The WHATWG HTML rule browsers apply to type="email", requiring at least one dot in the domain.
const emailPattern =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const Email = Schema.Trim.check(
  isFilled,
  Schema.isPattern(emailPattern, { message: "Adresse email invalide" }),
);

const invalidPhone = { message: "Numéro de téléphone invalide" };

const Phone = Schema.Trim.check(
  isFilled,
  Schema.isPattern(/^\+?[\d .-]+$/, invalidPhone).abort(),
  Schema.isBetweenLength(6, 20, invalidPhone),
);

export const RecordInput = Schema.Struct({
  firstName: Name,
  lastName: Name,
  email: Email,
  phone: Phone,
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
