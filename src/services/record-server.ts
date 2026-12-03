import { createServerFn } from "@tanstack/react-start";
import { Schema } from "effect";

import { getRecordRepository } from "@/data/record-repository";
import { RecordInput, createRecordService } from "@/services/record-service";

export const getBoard = createServerFn({ method: "GET" }).handler(() =>
  createRecordService(getRecordRepository(), new Date()).getBoard(),
);

export const createRecord = createServerFn({ method: "POST" })
  .validator(Schema.toStandardSchemaV1(RecordInput, { parseOptions: { errors: "all" } }))
  .handler(({ data }) => createRecordService(getRecordRepository(), new Date()).create(data));
