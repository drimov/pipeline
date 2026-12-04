import { createServerFn } from "@tanstack/react-start"
import { Effect } from "effect"

import * as PersonService from "@/services/person.service"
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
import { run } from "@/services/runtime"

export const getNavigationCounts = createServerFn({ method: "GET" }).handler(
  () => run(PersonService.getNavigationCounts)
)

export const getToday = createServerFn({ method: "GET" }).handler(() =>
  run(PersonService.getToday)
)

export const getPipeline = createServerFn({ method: "GET" })
  .validator(pipelineQueryValidator)
  .handler(({ data }) => run(PersonService.getPipeline(data)))

export const listPeople = createServerFn({ method: "GET" })
  .validator(peopleQueryValidator)
  .handler(({ data }) => run(PersonService.listPeople(data)))

export const getPerson = createServerFn({ method: "GET" })
  .validator(personIdInputValidator)
  .handler(({ data }) => run(PersonService.getPerson(data.id)))

export const findDuplicate = createServerFn({ method: "POST" })
  .validator(duplicateQueryInputValidator)
  .handler(({ data }) => run(PersonService.findDuplicate(data)))

export const createPerson = createServerFn({ method: "POST" })
  .validator(newPersonInputValidator)
  .handler(({ data }) =>
    run(Effect.map(PersonService.createPerson(data), (created) => created.id))
  )

export const editPersonDetails = createServerFn({ method: "POST" })
  .validator(personDetailsInputValidator)
  .handler(({ data }) => run(PersonService.editPersonDetails(data)))

export const savePerson = createServerFn({ method: "POST" })
  .validator(savePersonInputValidator)
  .handler(({ data }) => run(PersonService.savePerson(data)))

export const moveStage = createServerFn({ method: "POST" })
  .validator(moveStageInputValidator)
  .handler(({ data }) => run(PersonService.moveStage(data)))

export const finishProject = createServerFn({ method: "POST" })
  .validator(personIdInputValidator)
  .handler(({ data }) => run(PersonService.finishProject(data.id)))

export const setSignatureDate = createServerFn({ method: "POST" })
  .validator(signatureDateInputValidator)
  .handler(({ data }) => run(PersonService.setSignatureDate(data)))

export const dropProject = createServerFn({ method: "POST" })
  .validator(dropProjectInputValidator)
  .handler(({ data }) => run(PersonService.dropProject(data)))

export const markDone = createServerFn({ method: "POST" })
  .validator(personIdInputValidator)
  .handler(({ data }) => run(PersonService.markDone(data.id)))

export const undoDone = createServerFn({ method: "POST" })
  .validator(personIdInputValidator)
  .handler(({ data }) => run(PersonService.undoDone(data.id)))

export const postpone = createServerFn({ method: "POST" })
  .validator(personIdInputValidator)
  .handler(({ data }) => run(PersonService.postpone(data.id)))

export const archivePerson = createServerFn({ method: "POST" })
  .validator(personIdInputValidator)
  .handler(({ data }) => run(PersonService.archivePerson(data.id)))

export const restorePerson = createServerFn({ method: "POST" })
  .validator(personIdInputValidator)
  .handler(({ data }) => run(PersonService.restorePerson(data.id)))
