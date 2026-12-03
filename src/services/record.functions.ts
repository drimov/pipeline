import { createServerFn } from "@tanstack/react-start";

import { getRecordRepository } from "@/data/record-repository";
import { createRecordService } from "@/services/record.service";
import { recordInputValidator } from "@/services/record.validator";

export const getBoard = createServerFn({ method: "GET" }).handler(() =>
  createRecordService(getRecordRepository(), new Date()).getBoard(),
);

export const createRecord = createServerFn({ method: "POST" })
  .validator(recordInputValidator)
  .handler(({ data }) => createRecordService(getRecordRepository(), new Date()).create(data));
