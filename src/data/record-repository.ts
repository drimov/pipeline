import { asc } from "drizzle-orm";

import { getDatabase, type Database } from "@/data/db";
import { records } from "@/data/schema";

export type CrmRecord = typeof records.$inferSelect;
export type NewCrmRecord = Omit<CrmRecord, "id">;
export type RecordStatus = CrmRecord["status"];

export interface RecordRepository {
  create(input: NewCrmRecord): Promise<CrmRecord>;
  list(): Promise<CrmRecord[]>;
}

export function createRecordRepository(db: Database): RecordRepository {
  return {
    create: async (input) => {
      const [created] = await db.insert(records).values(input).returning();
      if (!created) throw new Error("Insertion de la fiche sans retour");
      return created;
    },
    list: () => db.select().from(records).orderBy(asc(records.createdAt)),
  };
}

export function getRecordRepository() {
  return createRecordRepository(getDatabase());
}
