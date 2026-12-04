import type {
  HistoryEntry,
  HistoryEntryRepository,
  HistoryKind,
  PersonEntry
} from "@/data/history-entry.repository"
import type {
  NewPerson,
  Person,
  PersonRepository,
  PersonType,
  RefusalReason,
  Source,
  Stage
} from "@/data/person.repository"
import type {
  SignatureRepository,
  SignatureWrite
} from "@/data/signature.repository"
import {
  addDays,
  daysBetween,
  localDate,
  monthOf,
  nextWeekday
} from "@/lib/calendar-date"
import type {
  DuplicateQueryInput,
  NewPersonInput,
  PersonDetailsInput,
  SavePersonInput,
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

export type Repositories = {
  people: PersonRepository
  history: HistoryEntryRepository
  signatures: SignatureRepository
}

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

export function createPersonService(repositories: Repositories, now: Date) {
  const { people, history, signatures } = repositories
  const today = localDate(now)

  async function find(id: string): Promise<Person> {
    const person = await people.get(id)
    if (!person) throw new Error("Personne introuvable")
    return person
  }

  function entry(
    kind: HistoryKind,
    text: string,
    reason: RefusalReason | null = null
  ): PersonEntry {
    return { date: today, kind, text, reason }
  }

  async function log(
    personId: string,
    kind: HistoryKind,
    text: string,
    reason: RefusalReason | null = null
  ) {
    await history.create({ personId, ...entry(kind, text, reason) })
  }

  async function currentSignature(personId: string) {
    return (await signatures.listByPerson(personId)).at(-1)
  }

  type StageChange = {
    patch: Partial<NewPerson>
    entry: PersonEntry
    signature?: SignatureWrite
  }

  function stageChange(
    person: Person,
    target: StageChoice
  ): StageChange | null {
    const revived = person.refusalReason !== null
    if (target === (person.stage ?? "none") && !revived) return null
    if (person.stage === "signed")
      throw new Error("Un projet signé se termine avec « Projet terminé ».")

    if (target === "none") {
      if (person.type !== "client")
        throw new Error("Un prospect a toujours une étape.")
      return {
        patch: { stage: null, amount: null },
        entry: entry("stage", "Projet clos")
      }
    }
    if (target === "to-contact" && person.type === "client")
      throw new Error("Un client ne repasse pas en « À contacter ».")

    if (target === "signed")
      return {
        patch: {
          stage: "signed",
          type: "client",
          refusalReason: null,
          refusedOn: null,
          clientSince: person.clientSince ?? monthOf(today)
        },
        entry: entry(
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
      }

    return {
      patch: { stage: target, refusalReason: null, refusedOn: null },
      entry: entry(
        "stage",
        `${revived ? "Relancé, passé en" : "Passé en"} ${stageLabels[target]}`
      )
    }
  }

  function write(
    id: string,
    patch: Partial<NewPerson>,
    entry?: PersonEntry,
    signature?: SignatureWrite
  ) {
    return signature
      ? people.update(id, patch, entry, signature)
      : people.update(id, patch, entry)
  }

  async function ensureDueFollowUp(id: string) {
    const status = followUpOf(await find(id), today)?.status
    if (status !== "overdue" && status !== "today")
      throw new Error("Aucune relance à traiter aujourd’hui.")
  }

  return {
    getNavigationCounts: async (): Promise<NavigationCounts> => {
      const all = (await people.list()).filter(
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
      }
    },

    getToday: async (): Promise<Today> => {
      const rows = (await people.list())
        .filter(
          (person) =>
            person.archivedAt === null && person.refusalReason === null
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
        overdueRemaining: overdue.filter(
          (row) => row.followUp.status !== "done"
        ).length
      }
    },

    getPipeline: async ({
      filter = "all",
      sort = "newest"
    }: {
      filter?: PipelineFilter
      sort?: PipelineSort
    } = {}): Promise<Pipeline> => {
      const deals = (await people.list())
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
                : (stageOrder
                    .slice(minimumStageIndex(person.type), index)
                    .at(-1) ?? null),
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
      }
    },

    listPeople: async ({
      type,
      filter = "all",
      query = ""
    }: {
      type: PersonType
      filter?: ProspectFilter | ClientFilter
      query?: string
    }): Promise<PeopleList> => {
      const matches: (person: Person) => boolean =
        type === "prospect"
          ? prospectFilterMatches[filter as ProspectFilter]
          : clientFilterMatches[filter as ClientFilter]
      const search = normalize(query)
      const ofType = (await people.list()).filter(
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
      }
    },

    getPerson: async (id: string): Promise<PersonDetail | null> => {
      const person = await people.get(id)
      if (!person) return null
      const signature =
        person.stage === "signed" ? await currentSignature(id) : undefined
      const stageOptions: StageChoice[] =
        person.type === "client"
          ? ["none", "in-discussion", "negotiation", "signed"]
          : [...stageOrder]
      return {
        ...summarize(person, today),
        firstName: person.firstName,
        lastName: person.lastName,
        source: person.source,
        referredBy: person.referredBy,
        about: person.about,
        refusedOn: person.refusedOn,
        archivedAt: person.archivedAt,
        history: await history.listByPerson(id),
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
          { kind: "tomorrow", date: addDays(today, 1) },
          { kind: "monday", date: nextWeekday(today, 1) },
          { kind: "thursday", date: nextWeekday(today, 4) },
          { kind: "in-two-weeks", date: addDays(today, 14) }
        ]
      }
    },

    findDuplicate: async (
      query: DuplicateQueryInput
    ): Promise<Duplicate | null> => {
      const phone = digits(query.phone)
      const email = normalize(query.email ?? "")
      const name =
        query.firstName && query.lastName
          ? normalize(`${query.firstName} ${query.lastName}`)
          : ""
      for (const person of await people.list()) {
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
          }
      }
      return null
    },

    create: async (input: NewPersonInput): Promise<Person> => {
      const client = input.type === "client"
      const followUpDate =
        input.followUp === "today"
          ? today
          : input.followUp === "tomorrow"
            ? addDays(today, 1)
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
        referredBy:
          input.source === "referral" ? orNull(input.referredBy) : null,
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
        createdAt: now
      }
      return people.create(
        person,
        entry("created", client ? "Ajouté comme client existant" : "Ajouté")
      )
    },

    editDetails: async (input: PersonDetailsInput): Promise<void> => {
      const person = await find(input.id)
      await people.update(
        person.id,
        {
          firstName: input.firstName,
          lastName: input.lastName,
          company: orNull(input.company),
          phone: orNull(input.phone),
          email: orNull(input.email),
          source: input.source ?? null,
          referredBy:
            input.source === "referral" ? orNull(input.referredBy) : null,
          clientSince:
            person.type === "client"
              ? (orNull(input.clientSince) ?? person.clientSince)
              : person.clientSince
        },
        entry("edited", "Coordonnées modifiées")
      )
    },

    save: async (input: SavePersonInput): Promise<void> => {
      const person = await find(input.id)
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
          : stageChange({ ...person, ...patch }, input.stage)
      const signature =
        input.amount !== undefined && person.stage === "signed"
          ? await currentSignature(person.id)
          : undefined
      if (input.note) await log(person.id, "note", input.note)
      await write(
        person.id,
        { ...patch, ...change?.patch },
        change?.entry,
        change?.signature ??
          (signature && {
            update: signature.id,
            patch: { amount: input.amount }
          })
      )
    },

    moveStage: async (id: string, stage: Stage): Promise<void> => {
      const person = await find(id)
      const change = stageChange(person, stage)
      if (change) await write(id, change.patch, change.entry, change.signature)
    },

    finishProject: async (id: string): Promise<void> => {
      const person = await find(id)
      if (person.stage !== "signed")
        throw new Error("Seul un projet signé peut être terminé.")
      await people.update(
        id,
        { stage: null, amount: null },
        entry(
          "finished",
          person.amount === null
            ? "Projet terminé"
            : `Projet terminé · ${euros(person.amount)}`
        )
      )
    },

    setSignatureDate: async (id: string, signedOn: string): Promise<void> => {
      const person = await find(id)
      const all = await signatures.listByPerson(id)
      const signature = person.stage === "signed" ? all.at(-1) : undefined
      if (!signature) throw new Error("Aucune signature en cours.")
      let firstSignedOn = signedOn
      for (const other of all)
        if (other.id !== signature.id && other.signedOn < firstSignedOn)
          firstSignedOn = other.signedOn
      const [first = signature] = all
      const sinceFirstSignature = person.clientSince === monthOf(first.signedOn)
      await people.update(
        id,
        sinceFirstSignature ? { clientSince: monthOf(firstSignedOn) } : {},
        undefined,
        { update: signature.id, patch: { signedOn } }
      )
    },

    dropProject: async (id: string, reason: RefusalReason): Promise<void> => {
      const person = await find(id)
      if (
        person.refusalReason !== null ||
        person.stage === null ||
        person.stage === "signed"
      )
        throw new Error("Ce projet ne peut pas être abandonné.")
      if (person.type === "prospect") {
        await people.update(id, {
          refusalReason: reason,
          refusedOn: today,
          followUpReason: null,
          followUpDate: null,
          followUpTime: null,
          followUpDoneOn: null
        })
        await log(
          id,
          "refused",
          `Pas intéressé · ${reasonLabels[reason]}`,
          reason
        )
        return
      }
      await people.update(id, { stage: null, amount: null })
      await log(
        id,
        "abandoned",
        `Projet abandonné · ${reasonLabels[reason]}`,
        reason
      )
    },

    markDone: async (id: string): Promise<void> => {
      await ensureDueFollowUp(id)
      await people.update(id, { followUpDoneOn: today })
      await log(id, "call-done", "Appel passé · relance clôturée")
    },

    undoDone: async (id: string): Promise<void> => {
      const person = await find(id)
      if (person.followUpDoneOn !== today)
        throw new Error("Aucun appel à annuler.")
      await people.update(id, { followUpDoneOn: null })
      const entry = (await history.listByPerson(id)).find(
        (candidate) =>
          candidate.kind === "call-done" && candidate.date === today
      )
      if (entry) await history.remove(entry.id)
    },

    postpone: async (id: string): Promise<void> => {
      await ensureDueFollowUp(id)
      await people.update(id, {
        followUpDate: addDays(today, 1),
        followUpTime: null
      })
    },

    archive: async (id: string): Promise<void> => {
      await find(id)
      await people.update(id, { archivedAt: today })
      await log(id, "archived", "Archivé")
    },

    restore: async (id: string): Promise<void> => {
      await find(id)
      await people.update(id, { archivedAt: null })
      await log(id, "restored", "Restauré")
    }
  }
}

export type PersonService = ReturnType<typeof createPersonService>
