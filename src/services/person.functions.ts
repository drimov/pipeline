import { createServerFn } from "@tanstack/react-start"

import { getHistoryEntryRepository } from "@/data/history-entry.repository"
import { getPersonRepository } from "@/data/person.repository"
import { getSignatureRepository } from "@/data/signature.repository"
import { createPersonService } from "@/services/person.service"
import {
  dropProjectInputValidator,
  duplicateQueryInputValidator,
  moveStageInputValidator,
  newPersonInputValidator,
  peopleQueryValidator,
  personDetailsInputValidator,
  personIdInputValidator,
  pipelineQueryValidator,
  savePersonInputValidator,
  signatureDateInputValidator
} from "@/services/person.validator"

function service() {
  return createPersonService(
    {
      people: getPersonRepository(),
      history: getHistoryEntryRepository(),
      signatures: getSignatureRepository()
    },
    new Date()
  )
}

export const getNavigationCounts = createServerFn({ method: "GET" }).handler(
  () => service().getNavigationCounts()
)

export const getToday = createServerFn({ method: "GET" }).handler(() =>
  service().getToday()
)

export const getPipeline = createServerFn({ method: "GET" })
  .validator(pipelineQueryValidator)
  .handler(({ data }) => service().getPipeline(data))

export const listPeople = createServerFn({ method: "GET" })
  .validator(peopleQueryValidator)
  .handler(({ data }) => service().listPeople(data))

export const getPerson = createServerFn({ method: "GET" })
  .validator(personIdInputValidator)
  .handler(({ data }) => service().getPerson(data.id))

export const findDuplicate = createServerFn({ method: "POST" })
  .validator(duplicateQueryInputValidator)
  .handler(({ data }) => service().findDuplicate(data))

export const createPerson = createServerFn({ method: "POST" })
  .validator(newPersonInputValidator)
  .handler(async ({ data }) => (await service().create(data)).id)

export const editPersonDetails = createServerFn({ method: "POST" })
  .validator(personDetailsInputValidator)
  .handler(({ data }) => service().editDetails(data))

export const savePerson = createServerFn({ method: "POST" })
  .validator(savePersonInputValidator)
  .handler(({ data }) => service().save(data))

export const moveStage = createServerFn({ method: "POST" })
  .validator(moveStageInputValidator)
  .handler(({ data }) => service().moveStage(data.id, data.stage))

export const finishProject = createServerFn({ method: "POST" })
  .validator(personIdInputValidator)
  .handler(({ data }) => service().finishProject(data.id))

export const setSignatureDate = createServerFn({ method: "POST" })
  .validator(signatureDateInputValidator)
  .handler(({ data }) => service().setSignatureDate(data.id, data.signedOn))

export const dropProject = createServerFn({ method: "POST" })
  .validator(dropProjectInputValidator)
  .handler(({ data }) => service().dropProject(data.id, data.reason))

export const markDone = createServerFn({ method: "POST" })
  .validator(personIdInputValidator)
  .handler(({ data }) => service().markDone(data.id))

export const undoDone = createServerFn({ method: "POST" })
  .validator(personIdInputValidator)
  .handler(({ data }) => service().undoDone(data.id))

export const postpone = createServerFn({ method: "POST" })
  .validator(personIdInputValidator)
  .handler(({ data }) => service().postpone(data.id))

export const archivePerson = createServerFn({ method: "POST" })
  .validator(personIdInputValidator)
  .handler(({ data }) => service().archive(data.id))

export const restorePerson = createServerFn({ method: "POST" })
  .validator(personIdInputValidator)
  .handler(({ data }) => service().restore(data.id))
