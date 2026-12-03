import type { CrmRecord, RecordRepository } from "@/data/record-repository";

export function createInMemoryRecordRepository(): RecordRepository {
  const rows: CrmRecord[] = [];

  return {
    create: async (input) => {
      const created = { ...input, id: crypto.randomUUID() };
      rows.push(created);
      return created;
    },
    list: async () => [...rows].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()),
  };
}
