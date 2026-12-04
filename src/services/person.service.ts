import { Data, DateTime, Duration, Effect } from "effect"

import {
  HistoryEntryRepository,
  type HistoryEntry,
  type HistoryKind,
  type PersonEntry
} from "@/data/history-entry.repository"
import {
  PersonRepository,
  type NewPerson,
  type Person,
  type PersonType,
  type RefusalReason,
  type Source,
  type Stage
} from "@/data/person.repository"
import {
  SignatureRepository,
  type SignatureWrite
} from "@/data/signature.repository"
import type {
  DropProjectInput,
  DuplicateQueryInput,
  MoveStageInput,
  NewPersonInput,
  PersonDetailsInput,
  SavePersonInput,
  SignatureDateInput,
  stageChoices
} from "@/services/person.validator"
import type {
  clientFilters,
  pipelineFilters,
  pipelineSorts,
  prospectFilters
} from "@/services/search.validator"

export type {
  HistoryEntry,
  HistoryKind,
  PersonType,
  RefusalReason,
  Source,
  Stage
}

export type StageChoice = (typeof stageChoices)[number]
export type ProspectFilter = (typeof prospectFilters)[number]
export type ClientFilter = (typeof clientFilters)[number]
export type PipelineFilter = (typeof pipelineFilters)[number]
export type PipelineSort = (typeof pipelineSorts)[number]

export class PersonNotFound extends Data.TaggedError("PersonNotFound")<{
  readonly id: string
}> {
  override readonly message = "Personne introuvable"
}

export class SignedProjectLocked extends Data.TaggedError(
  "SignedProjectLocked"
) {
  override readonly message =
    "Un projet signé se termine avec « Projet terminé »."
}

export class ProspectNeedsStage extends Data.TaggedError("ProspectNeedsStage") {
  override readonly message = "Un prospect a toujours une étape."
}

export class ClientCannotGoBackToContact extends Data.TaggedError(
  "ClientCannotGoBackToContact"
) {
  override readonly message = "Un client ne repasse pas en « À contacter »."
}

export class ProjectNotSigned extends Data.TaggedError("ProjectNotSigned") {
  override readonly message = "Seul un projet signé peut être terminé."
}

export class NoCurrentSignature extends Data.TaggedError("NoCurrentSignature") {
  override readonly message = "Aucune signature en cours."
}

export class ProjectCannotBeDropped extends Data.TaggedError(
  "ProjectCannotBeDropped"
) {
  override readonly message = "Ce projet ne peut pas être abandonné."
}

export class NoFollowUpDue extends Data.TaggedError("NoFollowUpDue") {
  override readonly message = "Aucune relance à traiter aujourd’hui."
}

export class NoCallToUndo extends Data.TaggedError("NoCallToUndo") {
  override readonly message = "Aucun appel à annuler."
}

export type PersonError =
  | PersonNotFound
  | SignedProjectLocked
  | ProspectNeedsStage
  | ClientCannotGoBackToContact
  | ProjectNotSigned
  | NoCurrentSignature
  | ProjectCannotBeDropped
  | NoFollowUpDue
  | NoCallToUndo

export type FollowUpStatus = "overdue" | "today" | "later" | "done"

export type FollowUp = {
  reason: string
  date: string
  time: string | null
  status: FollowUpStatus
  daysFromToday: number
}

export type PersonSummary = {
  id: string
  type: PersonType
  name: string
  company: string | null
  phone: string | null
  email: string | null
  stage: Stage | null
  amount: number | null
  refused: boolean
  refusalReason: RefusalReason | null
  archived: boolean
  clientSince: string | null
  followUp: FollowUp | null
  createdAt: Date
}

export type TodayRow = PersonSummary & {
  followUp: FollowUp
  canPostpone: boolean
}

export type Today = {
  today: string
  overdue: TodayRow[]
  dueToday: TodayRow[]
  total: number
  done: number
  overdueRemaining: number
}

export type PipelineCard = PersonSummary & {
  previousStage: Stage | null
  nextStage: Stage | null
}

export type PipelineColumn = {
  stage: Stage
  count: number
  total: number
  cards: PipelineCard[]
}

export type Pipeline = { openCount: number; columns: PipelineColumn[] }

export type PeopleList = { total: number; rows: PersonSummary[] }

export type NavigationCounts = {
  todayRemaining: number
  openDeals: number
  prospects: number
  clients: number
}

export type PersonDetail = PersonSummary & {
  firstName: string
  lastName: string
  source: Source | null
  referredBy: string | null
  about: string | null
  refusedOn: string | null
  archivedAt: string | null
  history: HistoryEntry[]
  signedOn: string | null
  currentStage: StageChoice
  stageOptions: StageChoice[]
  canDrop: boolean
  canFinish: boolean
  dueShortcuts: DueShortcut[]
}

export type DueShortcut = {
  kind: "tomorrow" | "monday" | "thursday" | "in-two-weeks"
  date: string
}

export type Duplicate = {
  id: string
  name: string
  match: "phone" | "email" | "name"
  archived: boolean
}

const stageOrder: readonly Stage[] = [
  "to-contact",
  "in-discussion",
  "negotiation",
  "signed"
]

const stageLabels: Record<StageChoice, string> = {
  "to-contact": "À contacter",
  "in-discussion": "En discussion",
  negotiation: "Négociation",
  signed: "Signé",
  none: "Pas de projet"
}

const reasonLabels: Record<RefusalReason, string> = {
  price: "Prix",
  timing: "Timing",
  competitor: "Concurrent",
  "no-need": "Pas le besoin",
  "no-answer": "Sans réponse",
  other: "Autre"
}

const euros = (amount: number) => `${amount.toLocaleString("fr-FR")} €`

const nameOf = (person: Person) => `${person.firstName} ${person.lastName}`

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()

const digits = (value: string | null | undefined) =>
  (value ?? "").replace(/\D/g, "")

const orNull = (value: string | undefined) => value || null

export const currentDay = Effect.map(
  DateTime.nowInCurrentZone,
  DateTime.formatIsoDate
)

const addDays = (now: DateTime.Zoned, days: number) =>
  DateTime.formatIsoDate(DateTime.add(now, { days }))

const nextWeekday = (now: DateTime.Zoned, weekday: number) =>
  addDays(now, ((weekday - DateTime.getPart(now, "weekDay") + 6) % 7) + 1)

const daysBetween = (from: string, to: string) =>
  Duration.toDays(
    DateTime.distance(DateTime.makeUnsafe(from), DateTime.makeUnsafe(to))
  )

export function followUpOf(person: Person, today: string): FollowUp | null {
  if (!person.followUpReason || !person.followUpDate) return null
  if (person.followUpDoneOn && person.followUpDoneOn !== today) return null
  const daysFromToday = daysBetween(today, person.followUpDate)
  const status: FollowUpStatus = person.followUpDoneOn
    ? "done"
    : daysFromToday < 0
      ? "overdue"
      : daysFromToday === 0
        ? "today"
        : "later"
  return {
    reason: person.followUpReason,
    date: person.followUpDate,
    time: person.followUpTime,
    status,
    daysFromToday
  }
}

export function summarize(person: Person, today: string): PersonSummary {
  return {
    id: person.id,
    type: person.type,
    name: nameOf(person),
    company: person.company,
    phone: person.phone,
    email: person.email,
    stage: person.stage,
    amount: person.amount,
    refused: person.refusalReason !== null,
    refusalReason: person.refusalReason,
    archived: person.archivedAt !== null,
    clientSince: person.clientSince,
    followUp: followUpOf(person, today),
    createdAt: person.createdAt
  }
}

export function isOpenDeal(person: Person): boolean {
  return (
    person.archivedAt === null &&
    person.refusalReason === null &&
    person.stage !== null &&
    person.stage !== "signed"
  )
}

type WithFollowUp<Row extends PersonSummary = PersonSummary> = Row & {
  followUp: FollowUp
}

const hasFollowUp = <Row extends PersonSummary>(
  row: Row
): row is WithFollowUp<Row> => row.followUp !== null

const followUpKey = ({ followUp }: WithFollowUp) =>
  `${followUp.date} ${followUp.time ?? "99:99"}`

const byFollowUp = (a: WithFollowUp, b: WithFollowUp) =>
  followUpKey(a).localeCompare(followUpKey(b)) ||
  a.name.localeCompare(b.name, "fr")

const isActiveFollowUp = (row: PersonSummary): row is WithFollowUp =>
  hasFollowUp(row) && row.followUp.status !== "done"

const byNearestFollowUpThenName = (a: PersonSummary, b: PersonSummary) => {
  if (isActiveFollowUp(a) && isActiveFollowUp(b)) return byFollowUp(a, b)
  return (
    Number(isActiveFollowUp(b)) - Number(isActiveFollowUp(a)) ||
    a.name.localeCompare(b.name, "fr")
  )
}

function minimumStageIndex(type: PersonType): number {
  return type === "client" ? 1 : 0
}

const prospectFilterMatches: Record<
  ProspectFilter,
  (person: Person) => boolean
> = {
  all: (person) => person.archivedAt === null,
  active: (person) =>
    person.archivedAt === null && person.refusalReason === null,
  "not-interested": (person) =>
    person.archivedAt === null && person.refusalReason !== null,
  archived: (person) => person.archivedAt !== null
}

const clientFilterMatches: Record<ClientFilter, (person: Person) => boolean> = {
  all: (person) => person.archivedAt === null,
  "with-project": (person) =>
    person.archivedAt === null && person.stage !== null,
  "without-project": (person) =>
    person.archivedAt === null && person.stage === null,
  archived: (person) => person.archivedAt !== null
}

const find = Effect.fn("find")(function* (id: string) {
  const person = yield* (yield* PersonRepository).get(id)
  if (!person) return yield* new PersonNotFound({ id })
  return person
})

const entry = Effect.fn("entry")(function* (
  kind: HistoryKind,
  text: string,
  reason: RefusalReason | null = null
) {
  return { date: yield* currentDay, kind, text, reason } satisfies PersonEntry
})

const log = Effect.fn("log")(function* (
  personId: string,
  kind: HistoryKind,
  text: string,
  reason: RefusalReason | null = null
) {
  const history = yield* HistoryEntryRepository
  yield* history.create({ personId, ...(yield* entry(kind, text, reason)) })
})

const currentSignature = Effect.fn("currentSignature")(function* (
  personId: string
) {
  return (yield* (yield* SignatureRepository).listByPerson(personId)).at(-1)
})

type StageChange = {
  patch: Partial<NewPerson>
  entry: PersonEntry
  signature?: SignatureWrite
}

const stageChange = Effect.fn("stageChange")(function* (
  person: Person,
  target: StageChoice
) {
  const revived = person.refusalReason !== null
  if (target === (person.stage ?? "none") && !revived) return null
  if (person.stage === "signed") return yield* new SignedProjectLocked()

  if (target === "none") {
    if (person.type !== "client") return yield* new ProspectNeedsStage()
    return {
      patch: { stage: null, amount: null },
      entry: yield* entry("stage", "Projet clos")
    } satisfies StageChange
  }
  if (target === "to-contact" && person.type === "client")
    return yield* new ClientCannotGoBackToContact()

  if (target === "signed") {
    const today = yield* currentDay
    return {
      patch: {
        stage: "signed",
        type: "client",
        refusalReason: null,
        refusedOn: null,
        clientSince: person.clientSince ?? today.slice(0, 7)
      },
      entry: yield* entry(
        "signed",
        person.type === "prospect" ? "Signé, devient client" : "Projet signé"
      ),
      signature: {
        create: {
          signedOn: today,
          amount: person.amount,
          source: person.source
        }
      }
    } satisfies StageChange
  }

  return {
    patch: { stage: target, refusalReason: null, refusedOn: null },
    entry: yield* entry(
      "stage",
      `${revived ? "Relancé, passé en" : "Passé en"} ${stageLabels[target]}`
    )
  } satisfies StageChange
})

const write = Effect.fn("write")(function* (
  id: string,
  patch: Partial<NewPerson>,
  entry?: PersonEntry | readonly PersonEntry[],
  signature?: SignatureWrite
) {
  const people = yield* PersonRepository
  return signature
    ? yield* people.update(id, patch, entry, signature)
    : yield* people.update(id, patch, entry)
})

const ensureDueFollowUp = Effect.fn("ensureDueFollowUp")(function* (
  id: string
) {
  const status = followUpOf(yield* find(id), yield* currentDay)?.status
  if (status !== "overdue" && status !== "today")
    return yield* new NoFollowUpDue()
})

export const getNavigationCounts = Effect.gen(function* () {
  const today = yield* currentDay
  const all = (yield* (yield* PersonRepository).list()).filter(
    (person) => person.archivedAt === null
  )
  const active = all.filter((person) => person.refusalReason === null)
  return {
    todayRemaining: active.filter((person) => {
      const status = followUpOf(person, today)?.status
      return status === "overdue" || status === "today"
    }).length,
    openDeals: active.filter(isOpenDeal).length,
    prospects: active.filter((person) => person.type === "prospect").length,
    clients: all.filter((person) => person.type === "client").length
  } satisfies NavigationCounts
})

export const getToday = Effect.gen(function* () {
  const today = yield* currentDay
  const rows = (yield* (yield* PersonRepository).list())
    .filter(
      (person) => person.archivedAt === null && person.refusalReason === null
    )
    .map((person) => summarize(person, today))
    .filter(hasFollowUp)
    .filter((row) => row.followUp.status !== "later")
    .sort(byFollowUp)
    .map((row) => ({
      ...row,
      canPostpone: row.followUp.status !== "done"
    }))
  const overdue = rows.filter((row) => row.followUp.daysFromToday < 0)
  return {
    today,
    overdue,
    dueToday: rows.filter((row) => !overdue.includes(row)),
    total: rows.length,
    done: rows.filter((row) => row.followUp.status === "done").length,
    overdueRemaining: overdue.filter((row) => row.followUp.status !== "done")
      .length
  } satisfies Today
})

export const getPipeline = Effect.fn("getPipeline")(function* ({
  filter = "all",
  sort = "newest"
}: {
  filter?: PipelineFilter
  sort?: PipelineSort
} = {}) {
  const today = yield* currentDay
  const deals = (yield* (yield* PersonRepository).list())
    .filter(
      (person) =>
        person.archivedAt === null &&
        person.refusalReason === null &&
        person.stage !== null &&
        (filter === "all" || person.type === filter)
    )
    .sort((a, b) =>
      sort === "newest"
        ? b.createdAt.getTime() - a.createdAt.getTime()
        : a.createdAt.getTime() - b.createdAt.getTime()
    )
  const columns = stageOrder.map((stage, index) => {
    const cards = deals
      .filter((person) => person.stage === stage)
      .map((person) => ({
        ...summarize(person, today),
        previousStage:
          stage === "signed"
            ? null
            : (stageOrder.slice(minimumStageIndex(person.type), index).at(-1) ??
              null),
        nextStage: stageOrder[index + 1] ?? null
      }))
    return {
      stage,
      count: cards.length,
      total: cards.reduce((sum, card) => sum + (card.amount ?? 0), 0),
      cards
    }
  })
  return {
    openCount: deals.filter((person) => person.stage !== "signed").length,
    columns
  } satisfies Pipeline
})

export const listPeople = Effect.fn("listPeople")(function* ({
  type,
  filter = "all",
  query = ""
}: {
  type: PersonType
  filter?: ProspectFilter | ClientFilter
  query?: string
}) {
  const today = yield* currentDay
  const matches: (person: Person) => boolean =
    type === "prospect"
      ? prospectFilterMatches[filter as ProspectFilter]
      : clientFilterMatches[filter as ClientFilter]
  const search = normalize(query)
  const ofType = (yield* (yield* PersonRepository).list()).filter(
    (person) => person.type === type
  )
  return {
    total: ofType.filter((person) => person.archivedAt === null).length,
    rows: ofType
      .filter(matches)
      .filter(
        (person) =>
          !search ||
          normalize(`${nameOf(person)} ${person.company ?? ""}`).includes(
            search
          )
      )
      .map((person) => summarize(person, today))
      .sort(byNearestFollowUpThenName)
  } satisfies PeopleList
})

export const getPerson = Effect.fn("getPerson")(function* (id: string) {
  const now = yield* DateTime.nowInCurrentZone
  const person = yield* (yield* PersonRepository).get(id)
  if (!person) return null
  const signature =
    person.stage === "signed" ? yield* currentSignature(id) : undefined
  const stageOptions: StageChoice[] =
    person.type === "client"
      ? ["none", "in-discussion", "negotiation", "signed"]
      : [...stageOrder]
  return {
    ...summarize(person, DateTime.formatIsoDate(now)),
    firstName: person.firstName,
    lastName: person.lastName,
    source: person.source,
    referredBy: person.referredBy,
    about: person.about,
    refusedOn: person.refusedOn,
    archivedAt: person.archivedAt,
    history: yield* (yield* HistoryEntryRepository).listByPerson(id),
    signedOn: signature?.signedOn ?? null,
    currentStage: person.stage ?? "none",
    stageOptions,
    canDrop:
      person.archivedAt === null &&
      person.refusalReason === null &&
      person.stage !== null &&
      person.stage !== "signed",
    canFinish: person.stage === "signed",
    dueShortcuts: [
      { kind: "tomorrow", date: addDays(now, 1) },
      { kind: "monday", date: nextWeekday(now, 1) },
      { kind: "thursday", date: nextWeekday(now, 4) },
      { kind: "in-two-weeks", date: addDays(now, 14) }
    ]
  } satisfies PersonDetail
})

export const findDuplicate = Effect.fn("findDuplicate")(function* (
  query: DuplicateQueryInput
) {
  const phone = digits(query.phone)
  const email = normalize(query.email ?? "")
  const name =
    query.firstName && query.lastName
      ? normalize(`${query.firstName} ${query.lastName}`)
      : ""
  for (const person of yield* (yield* PersonRepository).list()) {
    if (person.id === query.excludeId) continue
    const match =
      phone.length >= 6 && digits(person.phone) === phone
        ? "phone"
        : email && normalize(person.email ?? "") === email
          ? "email"
          : name && normalize(nameOf(person)) === name
            ? "name"
            : null
    if (match)
      return {
        id: person.id,
        name: nameOf(person),
        match,
        archived: person.archivedAt !== null
      } satisfies Duplicate
  }
  return null
})

export const createPerson = Effect.fn("createPerson")(function* (
  input: NewPersonInput
) {
  const now = yield* DateTime.nowInCurrentZone
  const today = DateTime.formatIsoDate(now)
  const client = input.type === "client"
  const followUpDate =
    input.followUp === "today"
      ? today
      : input.followUp === "tomorrow"
        ? addDays(now, 1)
        : input.followUp === "date"
          ? (input.followUpDate ?? null)
          : null
  const person: NewPerson = {
    type: input.type,
    firstName: input.firstName,
    lastName: input.lastName,
    company: orNull(input.company),
    phone: orNull(input.phone),
    email: orNull(input.email),
    source: input.source ?? null,
    referredBy: input.source === "referral" ? orNull(input.referredBy) : null,
    about: null,
    clientSince: client ? orNull(input.clientSince) : null,
    stage: client ? null : "to-contact",
    amount: null,
    refusalReason: null,
    refusedOn: null,
    followUpReason: followUpDate
      ? input.followUpReason ||
        (client ? "Prendre des nouvelles" : "Premier appel")
      : null,
    followUpDate,
    followUpTime: null,
    followUpDoneOn: null,
    archivedAt: null,
    createdAt: DateTime.toDate(now)
  }
  return yield* (yield* PersonRepository).create(
    person,
    yield* entry("created", client ? "Ajouté comme client existant" : "Ajouté")
  )
})

export const editPersonDetails = Effect.fn("editPersonDetails")(function* (
  input: PersonDetailsInput
) {
  const person = yield* find(input.id)
  yield* (yield* PersonRepository).update(
    person.id,
    {
      firstName: input.firstName,
      lastName: input.lastName,
      company: orNull(input.company),
      phone: orNull(input.phone),
      email: orNull(input.email),
      source: input.source ?? null,
      referredBy: input.source === "referral" ? orNull(input.referredBy) : null,
      clientSince:
        person.type === "client"
          ? (orNull(input.clientSince) ?? person.clientSince)
          : person.clientSince
    },
    yield* entry("edited", "Coordonnées modifiées")
  )
})

export const savePerson = Effect.fn("savePerson")(function* (
  input: SavePersonInput
) {
  const person = yield* find(input.id)
  const patch: Partial<NewPerson> = {}
  if (input.about !== undefined) patch.about = orNull(input.about)
  if (input.amount !== undefined) patch.amount = input.amount
  if (input.followUpReason && input.followUpDate) {
    patch.followUpReason = input.followUpReason
    patch.followUpDate = input.followUpDate
    patch.followUpTime = orNull(input.followUpTime)
    patch.followUpDoneOn = null
  }
  const change =
    input.stage === undefined
      ? null
      : yield* stageChange({ ...person, ...patch }, input.stage)
  const signature =
    input.amount !== undefined && person.stage === "signed"
      ? yield* currentSignature(person.id)
      : undefined
  const note = input.note ? yield* entry("note", input.note) : undefined
  const entries =
    change && note ? [change.entry, note] : (note ?? change?.entry)
  yield* write(
    person.id,
    { ...patch, ...change?.patch },
    entries,
    change?.signature ??
      (signature && {
        update: signature.id,
        patch: { amount: input.amount }
      })
  )
})

export const moveStage = Effect.fn("moveStage")(function* ({
  id,
  stage
}: MoveStageInput) {
  const person = yield* find(id)
  const change = yield* stageChange(person, stage)
  if (change) yield* write(id, change.patch, change.entry, change.signature)
})

export const finishProject = Effect.fn("finishProject")(function* (id: string) {
  const person = yield* find(id)
  if (person.stage !== "signed") return yield* new ProjectNotSigned()
  yield* (yield* PersonRepository).update(
    id,
    { stage: null, amount: null },
    yield* entry(
      "finished",
      person.amount === null
        ? "Projet terminé"
        : `Projet terminé · ${euros(person.amount)}`
    )
  )
})

export const setSignatureDate = Effect.fn("setSignatureDate")(function* ({
  id,
  signedOn
}: SignatureDateInput) {
  const person = yield* find(id)
  const all = yield* (yield* SignatureRepository).listByPerson(id)
  const signature = person.stage === "signed" ? all.at(-1) : undefined
  if (!signature) return yield* new NoCurrentSignature()
  let firstSignedOn = signedOn
  for (const other of all)
    if (other.id !== signature.id && other.signedOn < firstSignedOn)
      firstSignedOn = other.signedOn
  const [first = signature] = all
  const sinceFirstSignature = person.clientSince === first.signedOn.slice(0, 7)
  yield* (yield* PersonRepository).update(
    id,
    sinceFirstSignature ? { clientSince: firstSignedOn.slice(0, 7) } : {},
    undefined,
    { update: signature.id, patch: { signedOn } }
  )
})

export const dropProject = Effect.fn("dropProject")(function* ({
  id,
  reason
}: DropProjectInput) {
  const people = yield* PersonRepository
  const person = yield* find(id)
  if (
    person.refusalReason !== null ||
    person.stage === null ||
    person.stage === "signed"
  )
    return yield* new ProjectCannotBeDropped()
  if (person.type === "prospect") {
    yield* people.update(
      id,
      {
        refusalReason: reason,
        refusedOn: yield* currentDay,
        followUpReason: null,
        followUpDate: null,
        followUpTime: null,
        followUpDoneOn: null
      },
      yield* entry("refused", `Pas intéressé · ${reasonLabels[reason]}`, reason)
    )
    return
  }
  yield* people.update(
    id,
    { stage: null, amount: null },
    yield* entry(
      "abandoned",
      `Projet abandonné · ${reasonLabels[reason]}`,
      reason
    )
  )
})

export const markDone = Effect.fn("markDone")(function* (id: string) {
  yield* ensureDueFollowUp(id)
  yield* (yield* PersonRepository).update(
    id,
    { followUpDoneOn: yield* currentDay },
    yield* entry("call-done", "Appel passé · relance clôturée")
  )
})

export const undoDone = Effect.fn("undoDone")(function* (id: string) {
  const today = yield* currentDay
  const person = yield* find(id)
  if (person.followUpDoneOn !== today) return yield* new NoCallToUndo()
  const call = (yield* (yield* HistoryEntryRepository).listByPerson(id)).find(
    (candidate) => candidate.kind === "call-done" && candidate.date === today
  )
  yield* (yield* PersonRepository).update(
    id,
    { followUpDoneOn: null },
    undefined,
    undefined,
    call?.id
  )
})

export const postpone = Effect.fn("postpone")(function* (id: string) {
  yield* ensureDueFollowUp(id)
  yield* (yield* PersonRepository).update(id, {
    followUpDate: addDays(yield* DateTime.nowInCurrentZone, 1),
    followUpTime: null
  })
})

export const archivePerson = Effect.fn("archivePerson")(function* (id: string) {
  yield* find(id)
  yield* (yield* PersonRepository).update(
    id,
    { archivedAt: yield* currentDay },
    yield* entry("archived", "Archivé")
  )
})

export const restorePerson = Effect.fn("restorePerson")(function* (id: string) {
  yield* find(id)
  yield* (yield* PersonRepository).update(
    id,
    { archivedAt: null },
    yield* entry("restored", "Restauré")
  )
})
