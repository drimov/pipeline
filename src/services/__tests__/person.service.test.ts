import { DateTime, Effect } from "effect"
import { TestClock } from "effect/testing"
import { describe, expect, it, vi } from "vite-plus/test"

import { HistoryEntryRepository } from "@/data/history-entry.repository"
import { PersonRepository } from "@/data/person.repository"
import { SignatureRepository } from "@/data/signature.repository"
import {
  at,
  now,
  person,
  testRuntime,
  today
} from "@/services/__tests__/person-fixtures"
import {
  archivePerson,
  createPerson,
  dropProject,
  editPersonDetails,
  findDuplicate,
  finishProject,
  getNavigationCounts,
  getPerson,
  getPipeline,
  getToday,
  listPeople,
  markDone,
  moveStage,
  postpone,
  restorePerson,
  savePerson,
  setSignatureDate,
  undoDone
} from "@/services/person.service"

function setup(...args: Parameters<typeof testRuntime>) {
  const run = testRuntime(...args)
  return {
    run,
    stored: (id: string) =>
      run(Effect.flatMap(PersonRepository, (people) => people.get(id))),
    people: () => run(Effect.flatMap(PersonRepository, Effect.succeed)),
    storedHistory: (id: string) =>
      run(
        Effect.flatMap(HistoryEntryRepository, (history) =>
          history.listByPerson(id)
        )
      ),
    storedSignatures: () =>
      run(
        Effect.flatMap(SignatureRepository, (signatures) => signatures.list())
      )
  }
}

const failure = (tag: string, message: string) => ({
  _tag: tag,
  message: expect.stringContaining(message)
})

const newProspect = {
  type: "prospect" as const,
  firstName: "Léa",
  lastName: "Roy",
  phone: "06 12 34 56 78",
  followUp: "none" as const
}

describe("PersonService · Aujourd'hui", () => {
  it("liste les relances en retard puis celles du jour, sans les autres", async () => {
    const late = person({
      followUpReason: "Relancer",
      followUpDate: "2026-12-01"
    })
    const lateToo = person({
      firstName: "Aaron",
      followUpReason: "Relancer aussi",
      followUpDate: "2026-12-01"
    })
    const due = person({
      followUpReason: "Appeler",
      followUpDate: today,
      followUpTime: "14:30"
    })
    const dueEarly = person({
      followUpReason: "Appeler tôt",
      followUpDate: today,
      followUpTime: "09:00"
    })
    const later = person({
      followUpReason: "Plus tard",
      followUpDate: "2026-12-09"
    })
    const refused = person({
      followUpReason: "X",
      followUpDate: today,
      refusalReason: "price"
    })
    const archived = person({
      followUpReason: "X",
      followUpDate: today,
      archivedAt: "2026-11-01"
    })
    const closed = person({
      followUpReason: "Ancien",
      followUpDate: "2026-12-01",
      followUpDoneOn: "2026-12-01"
    })
    const { run } = setup({
      people: [later, due, late, refused, archived, closed, dueEarly, lateToo]
    })

    const result = await run(getToday)

    expect(result.today).toBe(today)
    expect(result.overdue.map((row) => row.id)).toEqual([lateToo.id, late.id])
    expect(result.overdue[1]?.followUp).toEqual({
      reason: "Relancer",
      date: "2026-12-01",
      time: null,
      status: "overdue",
      daysFromToday: -3
    })
    expect(result.dueToday.map((row) => row.id)).toEqual([dueEarly.id, due.id])
    expect(result).toMatchObject({ total: 4, done: 0, overdueRemaining: 2 })
  })

  it("suit le jour local de l'utilisateur, pas le jour UTC", async () => {
    const lateEvening = at({
      year: 2026,
      month: 12,
      day: 4,
      hour: 23,
      minute: 30
    })
    const afterMidnight = at({ year: 2026, month: 12, day: 5, minute: 30 })

    expect((await setup({}, lateEvening).run(getToday)).today).toBe(
      "2026-12-04"
    )
    expect((await setup({}, afterMidnight).run(getToday)).today).toBe(
      "2026-12-05"
    )
  })

  it("garde une relance faite grisée jusqu'au soir, sans « Demain »", async () => {
    const done = person({
      followUpReason: "Appeler",
      followUpDate: today,
      followUpDoneOn: today
    })
    const lateDone = person({
      followUpReason: "Relancer",
      followUpDate: "2026-12-01",
      followUpDoneOn: today
    })
    const { run } = setup({ people: [done, lateDone] })

    const result = await run(getToday)

    expect(result.dueToday[0]).toMatchObject({
      canPostpone: false,
      followUp: { status: "done" }
    })
    expect(result).toMatchObject({ total: 2, done: 2, overdueRemaining: 0 })
  })

  it("Fait clôture la relance et l'ajoute à l'historique ; annuler la rouvre", async () => {
    const due = person({ followUpReason: "Appeler", followUpDate: today })
    const { run, stored } = setup({ people: [due] })

    await run(markDone(due.id))
    expect((await stored(due.id))?.followUpDoneOn).toBe(today)
    expect((await run(getPerson(due.id)))?.history[0]).toMatchObject({
      kind: "call-done",
      text: "Appel passé · relance clôturée"
    })
    await expect(run(postpone(due.id))).rejects.toMatchObject({
      _tag: "NoFollowUpDue"
    })

    await run(undoDone(due.id))
    expect((await stored(due.id))?.followUpDoneOn).toBeNull()
    expect((await run(getPerson(due.id)))?.history).toEqual([])
    await expect(run(undoDone(due.id))).rejects.toMatchObject(
      failure("NoCallToUndo", "Aucun appel")
    )
  })

  it("Demain reporte la relance au lendemain", async () => {
    const due = person({
      followUpReason: "Appeler",
      followUpDate: "2026-12-02",
      followUpTime: "10:00"
    })
    const { run, stored } = setup({ people: [due] })

    await run(postpone(due.id))

    expect(await stored(due.id)).toMatchObject({
      followUpDate: "2026-12-05",
      followUpTime: null
    })
    expect((await run(getToday)).total).toBe(0)
  })

  it("refuse Fait ou Demain sans relance du jour", async () => {
    const free = person()
    const { run } = setup({ people: [free] })

    await expect(run(markDone(free.id))).rejects.toMatchObject(
      failure("NoFollowUpDue", "Aucune relance à traiter")
    )
    await expect(run(markDone("inconnu"))).rejects.toMatchObject(
      failure("PersonNotFound", "introuvable")
    )
  })

  it("annule Fait même sans entrée d'historique à retirer", async () => {
    const done = person({
      followUpReason: "Appeler",
      followUpDate: today,
      followUpDoneOn: today
    })
    const { run, stored } = setup({ people: [done] })

    await run(undoDone(done.id))

    expect((await stored(done.id))?.followUpDoneOn).toBeNull()
  })

  it("Fait clôture la relance et note l'appel en une seule écriture", async () => {
    const due = person({ followUpReason: "Appeler", followUpDate: today })
    const { run, people, storedHistory } = setup({ people: [due] })
    const update = vi.spyOn(await people(), "update")

    await run(markDone(due.id))

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(
      due.id,
      { followUpDoneOn: today },
      {
        date: today,
        kind: "call-done",
        text: "Appel passé · relance clôturée",
        reason: null
      }
    )
    expect(await storedHistory(due.id)).toHaveLength(1)
  })

  it("annuler Fait rouvre la relance et retire l'appel en une seule écriture", async () => {
    const due = person({ followUpReason: "Appeler", followUpDate: today })
    const { run, people, stored, storedHistory } = setup({ people: [due] })
    await run(markDone(due.id))
    const [call] = await storedHistory(due.id)
    const update = vi.spyOn(await people(), "update")

    await run(undoDone(due.id))

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(
      due.id,
      { followUpDoneOn: null },
      undefined,
      undefined,
      call?.id
    )
    expect((await stored(due.id))?.followUpDoneOn).toBeNull()
    expect(await storedHistory(due.id)).toEqual([])
  })

  it("Demain reporte la relance en une seule écriture", async () => {
    const due = person({ followUpReason: "Appeler", followUpDate: today })
    const { run, people } = setup({ people: [due] })
    const update = vi.spyOn(await people(), "update")

    await run(postpone(due.id))

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(due.id, {
      followUpDate: "2026-12-05",
      followUpTime: null
    })
  })

  it("le lendemain de Fait, la personne n'est plus dans Aujourd'hui sauf nouvelle relance", async () => {
    const closed = person({ followUpReason: "Appeler", followUpDate: today })
    const replanned = person({
      followUpReason: "Appeler",
      followUpDate: today
    })
    const { run } = setup({ people: [closed, replanned] })
    await run(markDone(closed.id))
    await run(markDone(replanned.id))
    await run(
      savePerson({
        id: replanned.id,
        followUpReason: "Envoyer le devis",
        followUpDate: "2026-12-05"
      })
    )

    await run(TestClock.adjust("1 day"))
    const nextDay = await run(getToday)

    expect(nextDay.today).toBe("2026-12-05")
    expect(nextDay.dueToday.map((row) => row.id)).toEqual([replanned.id])
    expect(nextDay.overdue).toEqual([])
    expect((await run(getPerson(closed.id)))?.followUp).toBeNull()
  })
})

describe("PersonService · Navigation", () => {
  it("compte les relances restantes, les projets ouverts, les prospects et les clients", async () => {
    const { run } = setup({
      people: [
        person({ followUpReason: "A", followUpDate: today }),
        person({ followUpReason: "B", followUpDate: "2026-12-01" }),
        person({
          followUpReason: "C",
          followUpDate: today,
          followUpDoneOn: today
        }),
        person({ followUpReason: "D", followUpDate: "2026-12-09" }),
        person({
          refusalReason: "price",
          followUpReason: "E",
          followUpDate: today
        }),
        person({ archivedAt: today }),
        person({ type: "client", stage: "signed" }),
        person({ type: "client", stage: null })
      ]
    })

    expect(await run(getNavigationCounts)).toEqual({
      todayRemaining: 2,
      openDeals: 4,
      prospects: 4,
      clients: 2
    })
  })
})

describe("PersonService · Pipeline", () => {
  it("range les projets ouverts par étape, avec nombre et total", async () => {
    const a = person({ stage: "to-contact" })
    const b = person({ stage: "negotiation", amount: 4800 })
    const c = person({
      type: "client",
      stage: "negotiation",
      amount: 7200
    })
    const signed = person({ type: "client", stage: "signed", amount: 5600 })
    const refused = person({ stage: "in-discussion", refusalReason: "price" })
    const archived = person({ stage: "in-discussion", archivedAt: today })
    const noProject = person({ type: "client", stage: null })
    const { run } = setup({
      people: [a, b, c, signed, refused, archived, noProject]
    })

    const pipeline = await run(getPipeline())

    expect(pipeline.openCount).toBe(3)
    expect(
      pipeline.columns.map(({ stage, count, total }) => [stage, count, total])
    ).toEqual([
      ["to-contact", 1, 0],
      ["in-discussion", 0, 0],
      ["negotiation", 2, 12000],
      ["signed", 1, 5600]
    ])
    expect(pipeline.columns[2]?.cards.map((card) => card.id)).toEqual([
      c.id,
      b.id
    ])
    expect(pipeline.columns[0]?.cards[0]).toMatchObject({
      previousStage: null,
      nextStage: "in-discussion"
    })
    expect(pipeline.columns[2]?.cards[0]).toMatchObject({
      previousStage: "in-discussion",
      nextStage: "signed"
    })
    expect(pipeline.columns[3]?.cards[0]).toMatchObject({
      previousStage: null,
      nextStage: null
    })
  })

  it("filtre par type et trie du plus ancien au plus récent", async () => {
    const prospect = person({ stage: "in-discussion" })
    const client = person({ type: "client", stage: "in-discussion" })
    const older = person({ stage: "in-discussion" })
    const { run } = setup({ people: [prospect, client, older] })

    const clients = await run(getPipeline({ filter: "client" }))
    const oldest = await run(getPipeline({ sort: "oldest" }))

    expect(clients.columns[1]?.cards.map((card) => card.id)).toEqual([
      client.id
    ])
    expect(clients.columns[1]?.cards[0]?.previousStage).toBeNull()
    expect(oldest.columns[1]?.cards.map((card) => card.id)).toEqual([
      prospect.id,
      client.id,
      older.id
    ])
  })
})

describe("PersonService · Listes", () => {
  const nearest = person({
    firstName: "Zoé",
    followUpReason: "A",
    followUpDate: "2026-12-05"
  })
  const furthest = person({
    firstName: "Yves",
    followUpReason: "B",
    followUpDate: "2026-12-20"
  })
  const noFollowUpB = person({ firstName: "Bruno", lastName: "Été" })
  const noFollowUpA = person({ firstName: "Alice", company: "Atelier Hélène" })
  const done = person({
    firstName: "Chloé",
    followUpReason: "C",
    followUpDate: today,
    followUpDoneOn: today
  })
  const refused = person({ firstName: "Rémi", refusalReason: "timing" })
  const archived = person({ firstName: "Paul", archivedAt: "2026-11-01" })
  const clientWith = person({
    type: "client",
    firstName: "Hugo",
    stage: "in-discussion"
  })
  const clientWithout = person({
    type: "client",
    firstName: "Claire",
    stage: null
  })
  const all = [
    nearest,
    furthest,
    noFollowUpB,
    noFollowUpA,
    done,
    refused,
    archived,
    clientWith,
    clientWithout
  ]

  it("trie les prospects par relance la plus proche, puis par nom", async () => {
    const { run } = setup({ people: all })

    const list = await run(listPeople({ type: "prospect" }))

    expect(list.total).toBe(6)
    expect(list.rows.map((row) => row.id)).toEqual([
      nearest.id,
      furthest.id,
      noFollowUpA.id,
      noFollowUpB.id,
      done.id,
      refused.id
    ])
  })

  it("trie les clients par relance la plus proche, puis par nom", async () => {
    const later = person({
      type: "client",
      stage: null,
      firstName: "Zacharie",
      followUpReason: "B",
      followUpDate: "2026-12-20"
    })
    const sooner = person({
      type: "client",
      stage: null,
      firstName: "Yasmine",
      followUpReason: "A",
      followUpDate: "2026-12-03",
      followUpTime: "09:00"
    })
    const { run } = setup({
      people: [clientWithout, later, clientWith, sooner]
    })

    const list = await run(listPeople({ type: "client" }))

    expect(list.rows.map((row) => row.id)).toEqual([
      sooner.id,
      later.id,
      clientWithout.id,
      clientWith.id
    ])
  })

  it.each([
    ["active", 5],
    ["not-interested", 1],
    ["archived", 1]
  ] as const)("filtre les prospects : %s", async (filter, count) => {
    const { run } = setup({ people: all })

    const list = await run(listPeople({ type: "prospect", filter }))

    expect(list.rows).toHaveLength(count)
  })

  it.each([
    ["all", 2],
    ["with-project", 1],
    ["without-project", 1],
    ["archived", 0]
  ] as const)("filtre les clients : %s", async (filter, count) => {
    const { run } = setup({ people: all })

    const list = await run(listPeople({ type: "client", filter }))

    expect(list.rows).toHaveLength(count)
  })

  it("cherche par nom ou entreprise, sans tenir compte des accents", async () => {
    const { run } = setup({ people: all })

    const byCompany = await run(
      listPeople({
        type: "prospect",
        query: "helene"
      })
    )
    const byName = await run(listPeople({ type: "prospect", query: "ETE" }))

    expect(byCompany.rows.map((row) => row.id)).toEqual([noFollowUpA.id])
    expect(byName.rows.map((row) => row.id)).toEqual([noFollowUpB.id])
  })
})

describe("PersonService · Fiche", () => {
  it("renvoie null pour une personne inconnue", async () => {
    expect(await setup().run(getPerson("inconnu"))).toBeNull()
  })

  it("propose les étapes d'un prospect et l'abandon", async () => {
    const lead = person({ stage: "in-discussion", source: "referral" })
    const { run } = setup({ people: [lead] })

    expect(await run(getPerson(lead.id))).toMatchObject({
      currentStage: "in-discussion",
      stageOptions: ["to-contact", "in-discussion", "negotiation", "signed"],
      canDrop: true,
      canFinish: false,
      signedOn: null,
      source: "referral"
    })
  })

  it("propose des échéances rapides pour planifier une relance", async () => {
    const lead = person({})
    const { run } = setup({ people: [lead] })

    expect((await run(getPerson(lead.id)))?.dueShortcuts).toEqual([
      { kind: "tomorrow", date: "2026-12-05" },
      { kind: "monday", date: "2026-12-07" },
      { kind: "thursday", date: "2026-12-10" },
      { kind: "in-two-weeks", date: "2026-12-18" }
    ])
  })

  it("calcule les échéances rapides par-delà la fin d'année, lundi exclu", async () => {
    const lead = person({})
    const monday = at({ year: 2026, month: 12, day: 28, hour: 10 })
    const { run } = setup({ people: [lead] }, monday)

    expect((await run(getPerson(lead.id)))?.dueShortcuts).toEqual([
      { kind: "tomorrow", date: "2026-12-29" },
      { kind: "monday", date: "2027-01-04" },
      { kind: "thursday", date: "2026-12-31" },
      { kind: "in-two-weeks", date: "2027-01-11" }
    ])
  })

  it("propose « Pas de projet » à un client, et Projet terminé une fois signé", async () => {
    const client = person({ type: "client", stage: null })
    const signed = person({ type: "client", stage: "signed", amount: 5600 })
    const { run } = setup({
      people: [client, signed],
      signatures: [
        {
          id: "s-1",
          personId: signed.id,
          signedOn: "2026-12-02",
          amount: 5600,
          source: null
        }
      ]
    })

    expect(await run(getPerson(client.id))).toMatchObject({
      currentStage: "none",
      stageOptions: ["none", "in-discussion", "negotiation", "signed"],
      canDrop: false
    })
    expect(await run(getPerson(signed.id))).toMatchObject({
      canFinish: true,
      canDrop: false,
      signedOn: "2026-12-02"
    })
  })
})

describe("PersonService · Étapes", () => {
  it("n'applique un changement d'étape qu'à l'enregistrement, avec historique", async () => {
    const lead = person({ stage: "to-contact" })
    const { run, stored } = setup({ people: [lead] })

    await run(savePerson({ id: lead.id, stage: "in-discussion" }))

    expect((await stored(lead.id))?.stage).toBe("in-discussion")
    expect((await run(getPerson(lead.id)))?.history[0]?.text).toBe(
      "Passé en En discussion"
    )
  })

  it("déplace une carte en Négociation et le note dans l'historique en une seule écriture", async () => {
    const lead = person({ stage: "in-discussion", refusalReason: null })
    const { run, people, stored, storedHistory } = setup({ people: [lead] })
    const update = vi.spyOn(await people(), "update")

    await run(moveStage({ id: lead.id, stage: "negotiation" }))

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(
      lead.id,
      { stage: "negotiation", refusalReason: null, refusedOn: null },
      { date: today, kind: "stage", text: "Passé en Négociation", reason: null }
    )
    expect((await stored(lead.id))?.stage).toBe("negotiation")
    expect(await storedHistory(lead.id)).toHaveLength(1)
  })

  it("enregistre le montant et l'étape en une seule écriture", async () => {
    const lead = person({ stage: "in-discussion" })
    const { run, people } = setup({ people: [lead] })
    const update = vi.spyOn(await people(), "update")

    await run(savePerson({ id: lead.id, amount: 4800, stage: "negotiation" }))

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(
      lead.id,
      expect.objectContaining({ amount: 4800, stage: "negotiation" }),
      expect.objectContaining({ kind: "stage", text: "Passé en Négociation" })
    )
  })

  it("n'enregistre rien quand l'étape choisie est impossible", async () => {
    const client = person({
      type: "client",
      stage: "in-discussion",
      amount: 900
    })
    const { run, stored, storedHistory } = setup({ people: [client] })

    await expect(
      run(savePerson({ id: client.id, amount: 2000, stage: "to-contact" }))
    ).rejects.toMatchObject(
      failure("ClientCannotGoBackToContact", "Un client ne repasse pas")
    )

    expect(await stored(client.id)).toMatchObject({
      stage: "in-discussion",
      amount: 900
    })
    expect(await storedHistory(client.id)).toEqual([])
  })

  it("ne fait rien quand l'étape ne change pas", async () => {
    const lead = person({ stage: "negotiation" })
    const { run } = setup({ people: [lead] })

    await run(moveStage({ id: lead.id, stage: "negotiation" }))

    expect((await run(getPerson(lead.id)))?.history).toEqual([])
  })

  it("signer un prospect en fait un client et enregistre une signature datée", async () => {
    const lead = person({
      stage: "negotiation",
      amount: 4800,
      source: "referral",
      followUpReason: "Lancement",
      followUpDate: "2026-12-08"
    })
    const { run, stored, storedSignatures } = setup({ people: [lead] })

    await run(moveStage({ id: lead.id, stage: "signed" }))

    expect(await stored(lead.id)).toMatchObject({
      type: "client",
      stage: "signed",
      clientSince: "2026-12",
      followUpReason: "Lancement"
    })
    expect(await storedSignatures()).toEqual([
      expect.objectContaining({
        personId: lead.id,
        signedOn: today,
        amount: 4800,
        source: "referral"
      })
    ])
    expect((await run(getPerson(lead.id)))?.history[0]?.text).toBe(
      "Signé, devient client"
    )
  })

  it("signer un prospect écrit le client, son entrée et sa signature datée du jour en une seule écriture", async () => {
    const lead = person({
      stage: "negotiation",
      amount: 4800,
      source: "referral"
    })
    const { run, people, storedSignatures } = setup({ people: [lead] })
    const update = vi.spyOn(await people(), "update")

    await run(moveStage({ id: lead.id, stage: "signed" }))

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(
      lead.id,
      expect.objectContaining({ type: "client", stage: "signed" }),
      expect.objectContaining({
        kind: "signed",
        text: "Signé, devient client"
      }),
      {
        create: { signedOn: today, amount: 4800, source: "referral" }
      }
    )
    expect(await storedSignatures()).toMatchObject([{ personId: lead.id }])
  })

  it("modifie le montant d'un projet signé et sa signature en une seule écriture", async () => {
    const signed = person({ type: "client", stage: "signed", amount: 5600 })
    const { run, people, storedSignatures } = setup({
      people: [signed],
      signatures: [
        {
          id: "s-1",
          personId: signed.id,
          signedOn: today,
          amount: 5600,
          source: null
        }
      ]
    })
    const update = vi.spyOn(await people(), "update")

    await run(savePerson({ id: signed.id, amount: 6000 }))

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(
      signed.id,
      { amount: 6000 },
      undefined,
      { update: "s-1", patch: { amount: 6000 } }
    )
    expect((await storedSignatures())[0]?.amount).toBe(6000)
  })

  it("corriger la date de la première signature déplace « Client depuis »", async () => {
    const lead = person({ stage: "negotiation" })
    const existing = person({
      type: "client",
      stage: "negotiation",
      clientSince: "2024-05"
    })
    const { run, stored } = setup({ people: [lead, existing] })
    await run(moveStage({ id: lead.id, stage: "signed" }))
    await run(moveStage({ id: existing.id, stage: "signed" }))

    await run(setSignatureDate({ id: lead.id, signedOn: "2026-10-15" }))
    await run(setSignatureDate({ id: existing.id, signedOn: "2026-10-15" }))

    expect((await stored(lead.id))?.clientSince).toBe("2026-10")
    expect((await stored(existing.id))?.clientSince).toBe("2024-05")
    expect((await run(getPerson(lead.id)))?.signedOn).toBe("2026-10-15")
  })

  it("garde « Client depuis » quand une signature plus récente change de date", async () => {
    const client = person({
      type: "client",
      stage: "signed",
      clientSince: "2026-03"
    })
    const { run, stored, storedSignatures } = setup({
      people: [client],
      signatures: [
        {
          id: "s-old",
          personId: client.id,
          signedOn: "2026-03-12",
          amount: 100,
          source: null
        },
        {
          id: "s-new",
          personId: client.id,
          signedOn: today,
          amount: 200,
          source: null
        }
      ]
    })

    await run(setSignatureDate({ id: client.id, signedOn: "2026-11-20" }))

    expect((await stored(client.id))?.clientSince).toBe("2026-03")
    expect(await storedSignatures()).toEqual([
      expect.objectContaining({ id: "s-old", signedOn: "2026-03-12" }),
      expect.objectContaining({ id: "s-new", signedOn: "2026-11-20" })
    ])
  })

  it("garde « Client depuis » d'un client qui signe un nouveau projet", async () => {
    const client = person({
      type: "client",
      stage: "negotiation",
      clientSince: "2024-05"
    })
    const { run, stored } = setup({ people: [client] })

    await run(moveStage({ id: client.id, stage: "signed" }))

    expect((await stored(client.id))?.clientSince).toBe("2024-05")
    expect((await run(getPerson(client.id)))?.history[0]?.text).toBe(
      "Projet signé"
    )
  })

  it("enregistre le montant avant de signer, pour la signature", async () => {
    const lead = person({ stage: "negotiation" })
    const { run, storedSignatures } = setup({ people: [lead] })

    await run(savePerson({ id: lead.id, amount: 3000, stage: "signed" }))

    expect((await storedSignatures())[0]?.amount).toBe(3000)
  })

  it("démarre un nouveau projet client en « En discussion »", async () => {
    const client = person({ type: "client", stage: null })
    const { run, stored } = setup({ people: [client] })

    await run(savePerson({ id: client.id, stage: "in-discussion" }))

    expect((await stored(client.id))?.stage).toBe("in-discussion")
  })

  it("refuse de placer un client en « À contacter »", async () => {
    const client = person({ type: "client", stage: "in-discussion" })
    const { run } = setup({ people: [client] })

    await expect(
      run(moveStage({ id: client.id, stage: "to-contact" }))
    ).rejects.toMatchObject(
      failure("ClientCannotGoBackToContact", "Un client ne repasse pas")
    )
  })

  it("refuse de sortir un projet signé autrement que par Projet terminé", async () => {
    const signed = person({ type: "client", stage: "signed" })
    const { run } = setup({ people: [signed] })

    await expect(
      run(moveStage({ id: signed.id, stage: "negotiation" }))
    ).rejects.toMatchObject(failure("SignedProjectLocked", "Projet terminé"))
  })

  it("passe un client en « Pas de projet », mais jamais un prospect", async () => {
    const client = person({ type: "client", stage: "negotiation", amount: 900 })
    const lead = person({ stage: "negotiation" })
    const { run, stored } = setup({ people: [client, lead] })

    await run(savePerson({ id: client.id, stage: "none" }))

    expect(await stored(client.id)).toMatchObject({
      stage: null,
      amount: null
    })
    await expect(
      run(savePerson({ id: lead.id, stage: "none" }))
    ).rejects.toMatchObject(
      failure("ProspectNeedsStage", "Un prospect a toujours une étape")
    )
  })

  it("relance un prospect pas intéressé en lui choisissant une étape", async () => {
    const lead = person({
      stage: "in-discussion",
      refusalReason: "timing",
      refusedOn: "2026-11-25"
    })
    const { run, stored } = setup({ people: [lead] })

    await run(savePerson({ id: lead.id, stage: "in-discussion" }))

    expect(await stored(lead.id)).toMatchObject({
      refusalReason: null,
      refusedOn: null
    })
    expect((await run(getPerson(lead.id)))?.history[0]?.text).toBe(
      "Relancé, passé en En discussion"
    )
  })

  it("Projet terminé retire le projet et garde le montant dans l'historique", async () => {
    const signed = person({ type: "client", stage: "signed", amount: 5600 })
    const unpriced = person({ type: "client", stage: "signed" })
    const { run, stored } = setup({ people: [signed, unpriced] })

    await run(finishProject(signed.id))
    await run(finishProject(unpriced.id))

    expect(await stored(signed.id)).toMatchObject({
      stage: null,
      amount: null
    })
    expect((await run(getPerson(signed.id)))?.history[0]?.text).toMatch(
      /^Projet terminé · 5\s600 €$/
    )
    expect((await run(getPerson(unpriced.id)))?.history[0]?.text).toBe(
      "Projet terminé"
    )
    await expect(run(finishProject(signed.id))).rejects.toMatchObject(
      failure("ProjectNotSigned", "Seul un projet signé")
    )
  })

  it("Projet terminé retire le projet et note le montant en une seule écriture", async () => {
    const signed = person({ type: "client", stage: "signed", amount: 5600 })
    const { run, people } = setup({ people: [signed] })
    const update = vi.spyOn(await people(), "update")

    await run(finishProject(signed.id))

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(
      signed.id,
      { stage: null, amount: null },
      expect.objectContaining({
        kind: "finished",
        text: expect.stringMatching(/^Projet terminé · 5\s600 €$/)
      })
    )
  })

  it("modifie la date de signature et le montant d'un projet signé", async () => {
    const signed = person({ type: "client", stage: "signed", amount: 5600 })
    const { run, storedSignatures } = setup({
      people: [signed],
      signatures: [
        {
          id: "s-1",
          personId: signed.id,
          signedOn: today,
          amount: 5600,
          source: null
        }
      ]
    })

    await run(setSignatureDate({ id: signed.id, signedOn: "2026-11-28" }))
    await run(savePerson({ id: signed.id, amount: 6000 }))

    expect(await storedSignatures()).toEqual([
      expect.objectContaining({ signedOn: "2026-11-28", amount: 6000 })
    ])
  })

  it("refuse de dater une signature absente", async () => {
    const lead = person({ stage: "negotiation" })
    const orphan = person({ type: "client", stage: "signed" })
    const { run } = setup({ people: [lead, orphan] })

    await expect(
      run(setSignatureDate({ id: lead.id, signedOn: today }))
    ).rejects.toMatchObject(failure("NoCurrentSignature", "Aucune signature"))
    await expect(
      run(setSignatureDate({ id: orphan.id, signedOn: today }))
    ).rejects.toMatchObject(failure("NoCurrentSignature", "Aucune signature"))
    await run(savePerson({ id: orphan.id, amount: 100 }))
  })
})

describe("PersonService · Refus et abandon", () => {
  it("Pas intéressé exige un motif, sort le prospect et clôt sa relance", async () => {
    const lead = person({
      stage: "in-discussion",
      followUpReason: "Appeler",
      followUpDate: today
    })
    const { run, stored } = setup({ people: [lead] })

    await run(dropProject({ id: lead.id, reason: "timing" }))

    expect(await stored(lead.id)).toMatchObject({
      refusalReason: "timing",
      refusedOn: today,
      followUpDate: null
    })
    expect((await run(getPerson(lead.id)))?.history[0]).toMatchObject({
      kind: "refused",
      text: "Pas intéressé · Timing",
      reason: "timing"
    })
    expect((await run(getToday)).total).toBe(0)
    expect((await run(getPipeline())).openCount).toBe(0)
  })

  it("Projet abandonné retire le projet d'un client, qui reste client", async () => {
    const client = person({ type: "client", stage: "negotiation", amount: 900 })
    const { run, stored } = setup({ people: [client] })

    await run(dropProject({ id: client.id, reason: "price" }))

    expect(await stored(client.id)).toMatchObject({
      type: "client",
      stage: null,
      amount: null
    })
    expect((await run(getPerson(client.id)))?.history[0]?.text).toBe(
      "Projet abandonné · Prix"
    )
  })

  it("Pas intéressé sort le prospect et note le motif en une seule écriture", async () => {
    const lead = person({ stage: "negotiation" })
    const { run, people } = setup({ people: [lead] })
    const update = vi.spyOn(await people(), "update")

    await run(dropProject({ id: lead.id, reason: "price" }))

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(
      lead.id,
      expect.objectContaining({ refusalReason: "price", refusedOn: today }),
      {
        date: today,
        kind: "refused",
        text: "Pas intéressé · Prix",
        reason: "price"
      }
    )
  })

  it("Projet abandonné retire le projet et note le motif en une seule écriture", async () => {
    const client = person({ type: "client", stage: "in-discussion" })
    const { run, people } = setup({ people: [client] })
    const update = vi.spyOn(await people(), "update")

    await run(dropProject({ id: client.id, reason: "timing" }))

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(
      client.id,
      { stage: null, amount: null },
      {
        date: today,
        kind: "abandoned",
        text: "Projet abandonné · Timing",
        reason: "timing"
      }
    )
  })

  it.each([
    ["signé", { type: "client" as const, stage: "signed" as const }],
    ["sans projet", { type: "client" as const, stage: null }],
    ["déjà refusé", { refusalReason: "price" as const }]
  ])("refuse l'abandon d'un projet %s", async (_, overrides) => {
    const target = person(overrides)
    const { run } = setup({ people: [target] })

    await expect(
      run(dropProject({ id: target.id, reason: "other" }))
    ).rejects.toMatchObject(
      failure("ProjectCannotBeDropped", "ne peut pas être abandonné")
    )
  })
})

describe("PersonService · Création et modification", () => {
  it("ajoute un prospect en « À contacter », sans relance par défaut", async () => {
    const { run } = setup()

    const created = await run(
      createPerson({
        ...newProspect,
        company: "",
        email: "",
        source: "referral",
        referredBy: "Hugo Faure"
      })
    )

    expect(created).toMatchObject({
      type: "prospect",
      stage: "to-contact",
      company: null,
      email: null,
      referredBy: "Hugo Faure",
      followUpDate: null,
      followUpReason: null,
      createdAt: DateTime.toDate(now)
    })
    expect((await run(getToday)).total).toBe(0)
    expect((await run(getPerson(created.id)))?.history[0]?.text).toBe("Ajouté")
  })

  it("ajoute un client existant sans projet, avec « Client depuis »", async () => {
    const { run } = setup()

    const created = await run(
      createPerson({
        ...newProspect,
        type: "client",
        clientSince: "2024-05",
        source: "website",
        referredBy: "ignoré"
      })
    )

    expect(created).toMatchObject({
      stage: null,
      clientSince: "2024-05",
      referredBy: null
    })
  })

  it.each([
    ["today", today, "Premier appel", "prospect"],
    ["tomorrow", "2026-12-05", "Premier appel", "prospect"],
    ["date", "2026-12-20", "Premier appel", "prospect"],
    ["today", today, "Prendre des nouvelles", "client"]
  ] as const)(
    "planifie la première relance : %s",
    async (followUp, date, reason, type) => {
      const { run } = setup()

      const created = await run(
        createPerson({
          ...newProspect,
          type,
          followUp,
          followUpDate: followUp === "date" ? date : undefined
        })
      )

      expect(created).toMatchObject({
        followUpDate: date,
        followUpReason: reason
      })
    }
  )

  it("garde le motif de relance saisi", async () => {
    const { run } = setup()

    const created = await run(
      createPerson({
        ...newProspect,
        followUp: "today",
        followUpReason: "Rappeler après le salon"
      })
    )

    expect(created.followUpReason).toBe("Rappeler après le salon")
    expect((await run(getToday)).total).toBe(1)
  })

  it("ignore une date choisie absente", async () => {
    const { run } = setup()

    const created = await run(
      createPerson({ ...newProspect, followUp: "date" })
    )

    expect(created.followUpDate).toBeNull()
  })

  it("modifie les coordonnées et le note dans l'historique", async () => {
    const client = person({
      type: "client",
      stage: null,
      clientSince: "2024-05"
    })
    const lead = person({ clientSince: null })
    const { run, stored } = setup({ people: [client, lead] })

    await run(
      editPersonDetails({
        id: client.id,
        firstName: "Élise",
        lastName: "Carpentier",
        email: "e@cabinet.fr",
        source: "referral",
        referredBy: "Claire",
        clientSince: ""
      })
    )
    await run(
      editPersonDetails({
        id: lead.id,
        firstName: "Léa",
        lastName: "Roy",
        phone: "0612345678",
        clientSince: "2020-01"
      })
    )

    expect(await stored(client.id)).toMatchObject({
      firstName: "Élise",
      email: "e@cabinet.fr",
      phone: null,
      referredBy: "Claire",
      clientSince: "2024-05"
    })
    expect((await stored(lead.id))?.clientSince).toBeNull()
    expect((await run(getPerson(client.id)))?.history[0]?.text).toBe(
      "Coordonnées modifiées"
    )
    await expect(
      run(editPersonDetails({ id: "inconnu", firstName: "A", lastName: "B" }))
    ).rejects.toMatchObject(failure("PersonNotFound", "introuvable"))
  })

  it("ajoute la personne et son entrée « Ajouté » en une seule écriture", async () => {
    const { run, people, storedHistory } = setup()
    const create = vi.spyOn(await people(), "create")

    const created = await run(createPerson(newProspect))

    expect(create).toHaveBeenCalledWith(expect.anything(), {
      date: today,
      kind: "created",
      text: "Ajouté",
      reason: null
    })
    expect(await storedHistory(created.id)).toHaveLength(1)
  })

  it("modifie les coordonnées et leur entrée d'historique en une seule écriture", async () => {
    const lead = person({})
    const { run, people, storedHistory } = setup({ people: [lead] })
    const update = vi.spyOn(await people(), "update")

    await run(
      editPersonDetails({
        id: lead.id,
        firstName: "Léa",
        lastName: "Roy",
        phone: "07 11 22 33 44"
      })
    )

    expect(update).toHaveBeenCalledWith(
      lead.id,
      expect.objectContaining({ phone: "07 11 22 33 44" }),
      {
        date: today,
        kind: "edited",
        text: "Coordonnées modifiées",
        reason: null
      }
    )
    expect(await storedHistory(lead.id)).toHaveLength(1)
  })

  it("met à jour « Client depuis » d'un client quand il est saisi", async () => {
    const client = person({ type: "client", stage: null })
    const { run, stored } = setup({ people: [client] })

    await run(
      editPersonDetails({
        id: client.id,
        firstName: "A",
        lastName: "B",
        phone: "0612345678",
        clientSince: "2023-02"
      })
    )

    expect((await stored(client.id))?.clientSince).toBe("2023-02")
  })

  it("enregistre note, à savoir, montant et relance planifiée", async () => {
    const lead = person({
      stage: "in-discussion",
      followUpReason: "Ancien",
      followUpDate: "2026-12-01",
      followUpDoneOn: "2026-12-01"
    })
    const { run, stored } = setup({ people: [lead] })

    await run(
      savePerson({
        id: lead.id,
        about: "Décide seule.",
        amount: 2400,
        note: "Appel, intéressée",
        followUpReason: "Envoyer le devis",
        followUpDate: "2026-12-09",
        followUpTime: "14:30"
      })
    )
    await run(savePerson({ id: lead.id, about: "" }))

    expect(await stored(lead.id)).toMatchObject({
      about: null,
      amount: 2400,
      followUpReason: "Envoyer le devis",
      followUpDate: "2026-12-09",
      followUpTime: "14:30",
      followUpDoneOn: null
    })
    expect((await run(getPerson(lead.id)))?.history[0]).toMatchObject({
      kind: "note",
      text: "Appel, intéressée"
    })
  })
})

describe("PersonService · Relance et compte rendu", () => {
  it("planifie une relance pour demain, visible dans la fiche et dans les listes", async () => {
    const lead = person({ stage: "in-discussion" })
    const client = person({ type: "client", stage: null })
    const { run } = setup({ people: [lead, client] })

    await run(
      savePerson({
        id: lead.id,
        followUpReason: "Envoyer le devis",
        followUpDate: "2026-12-05",
        followUpTime: "09:30"
      })
    )
    await run(
      savePerson({
        id: client.id,
        followUpReason: "Prendre des nouvelles",
        followUpDate: "2026-12-05"
      })
    )

    const tomorrow = { status: "later", daysFromToday: 1, date: "2026-12-05" }
    expect((await run(getPerson(lead.id)))?.followUp).toEqual({
      ...tomorrow,
      reason: "Envoyer le devis",
      time: "09:30"
    })
    expect(
      (await run(listPeople({ type: "prospect" }))).rows[0]?.followUp
    ).toMatchObject({ ...tomorrow, reason: "Envoyer le devis" })
    expect(
      (await run(listPeople({ type: "client" }))).rows[0]?.followUp
    ).toMatchObject({
      ...tomorrow,
      reason: "Prendre des nouvelles",
      time: null
    })
    expect((await run(getToday)).total).toBe(0)
  })

  it("le compte rendu passe en tête de l'historique, même avec un changement d'étape", async () => {
    const lead = person({})
    const { run } = setup({ people: [lead] })

    await run(
      savePerson({
        id: lead.id,
        stage: "in-discussion",
        note: "Intéressée, devis à envoyer"
      })
    )

    expect(
      (await run(getPerson(lead.id)))?.history.map((entry) => entry.text)
    ).toEqual(["Intéressée, devis à envoyer", "Passé en En discussion"])
  })

  it("écrit la fiche, l'étape et le compte rendu en une seule écriture", async () => {
    const lead = person({})
    const { run, people } = setup({ people: [lead] })
    const update = vi.spyOn(await people(), "update")

    await run(
      savePerson({ id: lead.id, stage: "negotiation", note: "Appel, ok" })
    )

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(
      lead.id,
      expect.objectContaining({ stage: "negotiation" }),
      [
        {
          date: today,
          kind: "stage",
          text: "Passé en Négociation",
          reason: null
        },
        { date: today, kind: "note", text: "Appel, ok", reason: null }
      ]
    )
  })
})

describe("PersonService · Archivage et doublons", () => {
  it("archive puis restaure une fiche", async () => {
    const lead = person({ followUpReason: "A", followUpDate: today })
    const { run } = setup({ people: [lead] })

    await run(archivePerson(lead.id))
    expect((await run(getToday)).total).toBe(0)
    expect(
      (await run(listPeople({ type: "prospect", filter: "archived" }))).rows
    ).toHaveLength(1)
    expect((await run(getPerson(lead.id)))?.archived).toBe(true)

    await run(restorePerson(lead.id))
    expect((await run(getToday)).total).toBe(1)
    expect(
      (await run(getPerson(lead.id)))?.history.map((entry) => entry.kind)
    ).toEqual(["restored", "archived"])
  })

  it("archiver écrit la fiche et son entrée « Archivé » en une seule écriture", async () => {
    const lead = person()
    const { run, people, storedHistory } = setup({ people: [lead] })
    const update = vi.spyOn(await people(), "update")

    await run(archivePerson(lead.id))

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(
      lead.id,
      { archivedAt: today },
      { date: today, kind: "archived", text: "Archivé", reason: null }
    )
    expect(await storedHistory(lead.id)).toHaveLength(1)
  })

  it("restaurer écrit la fiche et son entrée « Restauré » en une seule écriture", async () => {
    const lead = person({ archivedAt: "2026-11-01" })
    const { run, people, storedHistory } = setup({ people: [lead] })
    const update = vi.spyOn(await people(), "update")

    await run(restorePerson(lead.id))

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(
      lead.id,
      { archivedAt: null },
      { date: today, kind: "restored", text: "Restauré", reason: null }
    )
    expect(await storedHistory(lead.id)).toHaveLength(1)
  })

  it("une fiche archivée n'est plus comptée nulle part, puis revient à sa place une fois restaurée", async () => {
    const client = person({
      type: "client",
      stage: "negotiation",
      amount: 4800,
      followUpReason: "Relancer",
      followUpDate: today
    })
    const { run } = setup({ people: [client] })
    const before = {
      counts: await run(getNavigationCounts),
      pipeline: await run(getPipeline()),
      clients: await run(listPeople({ type: "client" }))
    }

    await run(archivePerson(client.id))

    expect(await run(getNavigationCounts)).toEqual({
      todayRemaining: 0,
      openDeals: 0,
      prospects: 0,
      clients: 0
    })
    expect((await run(getToday)).total).toBe(0)
    const pipeline = await run(getPipeline())
    expect(pipeline.openCount).toBe(0)
    expect(pipeline.columns[2]).toMatchObject({ count: 0, total: 0 })
    expect(await run(listPeople({ type: "client" }))).toEqual({
      total: 0,
      rows: []
    })
    expect(
      (await run(listPeople({ type: "client", filter: "archived" }))).rows
    ).toMatchObject([{ id: client.id, stage: "negotiation", amount: 4800 }])

    await run(restorePerson(client.id))

    expect(await run(getNavigationCounts)).toEqual(before.counts)
    expect(await run(getPipeline())).toEqual(before.pipeline)
    expect(await run(listPeople({ type: "client" }))).toEqual(before.clients)
  })

  it("archiver ou restaurer une fiche inconnue échoue sans rien écrire", async () => {
    const { run, storedHistory } = setup()

    await expect(run(archivePerson("inconnu"))).rejects.toMatchObject(
      failure("PersonNotFound", "Personne introuvable")
    )
    await expect(run(restorePerson("inconnu"))).rejects.toMatchObject(
      failure("PersonNotFound", "Personne introuvable")
    )
    expect(await storedHistory("inconnu")).toEqual([])
  })

  it("repère un doublon par téléphone, email ou nom, archivés compris", async () => {
    const phone = person({ phone: "06 12 34 56 78" })
    const email = person({ email: "Lea@Roy.fr" })
    const named = person({
      firstName: "Élise",
      lastName: "Carpentier",
      archivedAt: today
    })
    const { run } = setup({ people: [phone, email, named] })

    expect(await run(findDuplicate({ phone: "0612345678" }))).toMatchObject({
      id: phone.id,
      match: "phone",
      archived: false
    })
    expect(await run(findDuplicate({ email: "lea@roy.fr" }))).toMatchObject({
      id: email.id,
      match: "email"
    })
    expect(
      await run(
        findDuplicate({
          firstName: "elise",
          lastName: "carpentier"
        })
      )
    ).toMatchObject({ id: named.id, match: "name", archived: true })
    expect(
      await run(findDuplicate({ phone: "0612345678", excludeId: phone.id }))
    ).toBeNull()
    expect(await run(findDuplicate({ firstName: "Elise" }))).toBeNull()
    expect(await run(findDuplicate({ phone: "06" }))).toBeNull()
  })
})
