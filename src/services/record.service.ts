import type { CrmRecord, RecordRepository, RecordStatus } from "@/data/record-repository";
import type { RecordInput } from "@/services/record.validator";

export type { CrmRecord, RecordStatus };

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
