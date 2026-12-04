import { describe, expect, it, vi } from "vite-plus/test"

import {
  now,
  person,
  repositories,
  today
} from "@/services/__tests__/person-fixtures"
import { createPersonService } from "@/services/person.service"

function setup(seed: Parameters<typeof repositories>[0] = {}) {
  const repos = repositories(seed)
  return { repos, service: createPersonService(repos, now) }
}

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
    const { service } = setup({
      people: [later, due, late, refused, archived, closed, dueEarly, lateToo]
    })

    const result = await service.getToday()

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
    const { service } = setup({ people: [done, lateDone] })

    const result = await service.getToday()

    expect(result.dueToday[0]).toMatchObject({
      canPostpone: false,
      followUp: { status: "done" }
    })
    expect(result).toMatchObject({ total: 2, done: 2, overdueRemaining: 0 })
  })

  it("Fait clôture la relance et l'ajoute à l'historique ; annuler la rouvre", async () => {
    const due = person({ followUpReason: "Appeler", followUpDate: today })
    const { service, repos } = setup({ people: [due] })

    await service.markDone(due.id)
    expect((await repos.people.get(due.id))?.followUpDoneOn).toBe(today)
    expect((await service.getPerson(due.id))?.history[0]).toMatchObject({
      kind: "call-done",
      text: "Appel passé · relance clôturée"
    })
    await expect(service.postpone(due.id)).rejects.toThrow()

    await service.undoDone(due.id)
    expect((await repos.people.get(due.id))?.followUpDoneOn).toBeNull()
    expect((await service.getPerson(due.id))?.history).toEqual([])
    await expect(service.undoDone(due.id)).rejects.toThrow("Aucun appel")
  })

  it("Demain reporte la relance au lendemain", async () => {
    const due = person({
      followUpReason: "Appeler",
      followUpDate: "2026-12-02",
      followUpTime: "10:00"
    })
    const { service, repos } = setup({ people: [due] })

    await service.postpone(due.id)

    expect(await repos.people.get(due.id)).toMatchObject({
      followUpDate: "2026-12-05",
      followUpTime: null
    })
    expect((await service.getToday()).total).toBe(0)
  })

  it("refuse Fait ou Demain sans relance du jour", async () => {
    const free = person()
    const { service } = setup({ people: [free] })

    await expect(service.markDone(free.id)).rejects.toThrow(
      "Aucune relance à traiter"
    )
    await expect(service.markDone("inconnu")).rejects.toThrow("introuvable")
  })

  it("annule Fait même sans entrée d'historique à retirer", async () => {
    const done = person({
      followUpReason: "Appeler",
      followUpDate: today,
      followUpDoneOn: today
    })
    const { service, repos } = setup({ people: [done] })

    await service.undoDone(done.id)

    expect((await repos.people.get(done.id))?.followUpDoneOn).toBeNull()
  })
})

describe("PersonService · Navigation", () => {
  it("compte les relances restantes, les projets ouverts, les prospects et les clients", async () => {
    const { service } = setup({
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

    expect(await service.getNavigationCounts()).toEqual({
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
    const { service } = setup({
      people: [a, b, c, signed, refused, archived, noProject]
    })

    const pipeline = await service.getPipeline()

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
    const { service } = setup({ people: [prospect, client, older] })

    const clients = await service.getPipeline({ filter: "client" })
    const oldest = await service.getPipeline({ sort: "oldest" })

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
    const { service } = setup({ people: all })

    const list = await service.listPeople({ type: "prospect" })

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
    const { service } = setup({
      people: [clientWithout, later, clientWith, sooner]
    })

    const list = await service.listPeople({ type: "client" })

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
    const { service } = setup({ people: all })

    const list = await service.listPeople({ type: "prospect", filter })

    expect(list.rows).toHaveLength(count)
  })

  it.each([
    ["all", 2],
    ["with-project", 1],
    ["without-project", 1],
    ["archived", 0]
  ] as const)("filtre les clients : %s", async (filter, count) => {
    const { service } = setup({ people: all })

    const list = await service.listPeople({ type: "client", filter })

    expect(list.rows).toHaveLength(count)
  })

  it("cherche par nom ou entreprise, sans tenir compte des accents", async () => {
    const { service } = setup({ people: all })

    const byCompany = await service.listPeople({
      type: "prospect",
      query: "helene"
    })
    const byName = await service.listPeople({ type: "prospect", query: "ETE" })

    expect(byCompany.rows.map((row) => row.id)).toEqual([noFollowUpA.id])
    expect(byName.rows.map((row) => row.id)).toEqual([noFollowUpB.id])
  })
})

describe("PersonService · Fiche", () => {
  it("renvoie null pour une personne inconnue", async () => {
    expect(await setup().service.getPerson("inconnu")).toBeNull()
  })

  it("propose les étapes d'un prospect et l'abandon", async () => {
    const lead = person({ stage: "in-discussion", source: "referral" })
    const { service } = setup({ people: [lead] })

    expect(await service.getPerson(lead.id)).toMatchObject({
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
    const { service } = setup({ people: [lead] })

    expect((await service.getPerson(lead.id))?.dueShortcuts).toEqual([
      { kind: "tomorrow", date: "2026-12-05" },
      { kind: "monday", date: "2026-12-07" },
      { kind: "thursday", date: "2026-12-10" },
      { kind: "in-two-weeks", date: "2026-12-18" }
    ])
  })

  it("propose « Pas de projet » à un client, et Projet terminé une fois signé", async () => {
    const client = person({ type: "client", stage: null })
    const signed = person({ type: "client", stage: "signed", amount: 5600 })
    const { service } = setup({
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

    expect(await service.getPerson(client.id)).toMatchObject({
      currentStage: "none",
      stageOptions: ["none", "in-discussion", "negotiation", "signed"],
      canDrop: false
    })
    expect(await service.getPerson(signed.id)).toMatchObject({
      canFinish: true,
      canDrop: false,
      signedOn: "2026-12-02"
    })
  })
})

describe("PersonService · Étapes", () => {
  it("n'applique un changement d'étape qu'à l'enregistrement, avec historique", async () => {
    const lead = person({ stage: "to-contact" })
    const { service, repos } = setup({ people: [lead] })

    await service.save({ id: lead.id, stage: "in-discussion" })

    expect((await repos.people.get(lead.id))?.stage).toBe("in-discussion")
    expect((await service.getPerson(lead.id))?.history[0]?.text).toBe(
      "Passé en En discussion"
    )
  })

  it("déplace une carte en Négociation et le note dans l'historique en une seule écriture", async () => {
    const lead = person({ stage: "in-discussion", refusalReason: null })
    const { service, repos } = setup({ people: [lead] })
    const update = vi.spyOn(repos.people, "update")

    await service.moveStage(lead.id, "negotiation")

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(
      lead.id,
      { stage: "negotiation", refusalReason: null, refusedOn: null },
      { date: today, kind: "stage", text: "Passé en Négociation", reason: null }
    )
    expect((await repos.people.get(lead.id))?.stage).toBe("negotiation")
    expect(await repos.history.listByPerson(lead.id)).toHaveLength(1)
  })

  it("enregistre le montant et l'étape en une seule écriture", async () => {
    const lead = person({ stage: "in-discussion" })
    const { service, repos } = setup({ people: [lead] })
    const update = vi.spyOn(repos.people, "update")

    await service.save({ id: lead.id, amount: 4800, stage: "negotiation" })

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
    const { service, repos } = setup({ people: [client] })

    await expect(
      service.save({ id: client.id, amount: 2000, stage: "to-contact" })
    ).rejects.toThrow("Un client ne repasse pas")

    expect(await repos.people.get(client.id)).toMatchObject({
      stage: "in-discussion",
      amount: 900
    })
    expect(await repos.history.listByPerson(client.id)).toEqual([])
  })

  it("ne fait rien quand l'étape ne change pas", async () => {
    const lead = person({ stage: "negotiation" })
    const { service } = setup({ people: [lead] })

    await service.moveStage(lead.id, "negotiation")

    expect((await service.getPerson(lead.id))?.history).toEqual([])
  })

  it("signer un prospect en fait un client et enregistre une signature datée", async () => {
    const lead = person({
      stage: "negotiation",
      amount: 4800,
      source: "referral",
      followUpReason: "Lancement",
      followUpDate: "2026-12-08"
    })
    const { service, repos } = setup({ people: [lead] })

    await service.moveStage(lead.id, "signed")

    expect(await repos.people.get(lead.id)).toMatchObject({
      type: "client",
      stage: "signed",
      clientSince: "2026-12",
      followUpReason: "Lancement"
    })
    expect(await repos.signatures.list()).toEqual([
      expect.objectContaining({
        personId: lead.id,
        signedOn: today,
        amount: 4800,
        source: "referral"
      })
    ])
    expect((await service.getPerson(lead.id))?.history[0]?.text).toBe(
      "Signé, devient client"
    )
  })

  it("signer un prospect écrit le client, son entrée et sa signature datée du jour en une seule écriture", async () => {
    const lead = person({
      stage: "negotiation",
      amount: 4800,
      source: "referral"
    })
    const { service, repos } = setup({ people: [lead] })
    const update = vi.spyOn(repos.people, "update")

    await service.moveStage(lead.id, "signed")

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
    expect(await repos.signatures.listByPerson(lead.id)).toHaveLength(1)
  })

  it("modifie le montant d'un projet signé et sa signature en une seule écriture", async () => {
    const signed = person({ type: "client", stage: "signed", amount: 5600 })
    const { service, repos } = setup({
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
    const update = vi.spyOn(repos.people, "update")

    await service.save({ id: signed.id, amount: 6000 })

    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledWith(
      signed.id,
      { amount: 6000 },
      undefined,
      { update: "s-1", patch: { amount: 6000 } }
    )
    expect((await repos.signatures.list())[0]?.amount).toBe(6000)
  })

  it("corriger la date de la première signature déplace « Client depuis »", async () => {
    const lead = person({ stage: "negotiation" })
    const existing = person({
      type: "client",
      stage: "negotiation",
      clientSince: "2024-05"
    })
    const { service, repos } = setup({ people: [lead, existing] })
    await service.moveStage(lead.id, "signed")
    await service.moveStage(existing.id, "signed")

    await service.setSignatureDate(lead.id, "2026-10-15")
    await service.setSignatureDate(existing.id, "2026-10-15")

    expect((await repos.people.get(lead.id))?.clientSince).toBe("2026-10")
    expect((await repos.people.get(existing.id))?.clientSince).toBe("2024-05")
    expect((await service.getPerson(lead.id))?.signedOn).toBe("2026-10-15")
  })

  it("garde « Client depuis » quand une signature plus récente change de date", async () => {
    const client = person({
      type: "client",
      stage: "signed",
      clientSince: "2026-03"
    })
    const { service, repos } = setup({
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

    await service.setSignatureDate(client.id, "2026-11-20")

    expect((await repos.people.get(client.id))?.clientSince).toBe("2026-03")
    expect(await repos.signatures.list()).toEqual([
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
    const { service, repos } = setup({ people: [client] })

    await service.moveStage(client.id, "signed")

    expect((await repos.people.get(client.id))?.clientSince).toBe("2024-05")
    expect((await service.getPerson(client.id))?.history[0]?.text).toBe(
      "Projet signé"
    )
  })

  it("enregistre le montant avant de signer, pour la signature", async () => {
    const lead = person({ stage: "negotiation" })
    const { service, repos } = setup({ people: [lead] })

    await service.save({ id: lead.id, amount: 3000, stage: "signed" })

    expect((await repos.signatures.list())[0]?.amount).toBe(3000)
  })

  it("démarre un nouveau projet client en « En discussion »", async () => {
    const client = person({ type: "client", stage: null })
    const { service, repos } = setup({ people: [client] })

    await service.save({ id: client.id, stage: "in-discussion" })

    expect((await repos.people.get(client.id))?.stage).toBe("in-discussion")
  })

  it("refuse de placer un client en « À contacter »", async () => {
    const client = person({ type: "client", stage: "in-discussion" })
    const { service } = setup({ people: [client] })

    await expect(service.moveStage(client.id, "to-contact")).rejects.toThrow(
      "Un client ne repasse pas"
    )
  })

  it("refuse de sortir un projet signé autrement que par Projet terminé", async () => {
    const signed = person({ type: "client", stage: "signed" })
    const { service } = setup({ people: [signed] })

    await expect(service.moveStage(signed.id, "negotiation")).rejects.toThrow(
      "Projet terminé"
    )
  })

  it("passe un client en « Pas de projet », mais jamais un prospect", async () => {
    const client = person({ type: "client", stage: "negotiation", amount: 900 })
    const lead = person({ stage: "negotiation" })
    const { service, repos } = setup({ people: [client, lead] })

    await service.save({ id: client.id, stage: "none" })

    expect(await repos.people.get(client.id)).toMatchObject({
      stage: null,
      amount: null
    })
    await expect(service.save({ id: lead.id, stage: "none" })).rejects.toThrow(
      "Un prospect a toujours une étape"
    )
  })

  it("relance un prospect pas intéressé en lui choisissant une étape", async () => {
    const lead = person({
      stage: "in-discussion",
      refusalReason: "timing",
      refusedOn: "2026-11-25"
    })
    const { service, repos } = setup({ people: [lead] })

    await service.save({ id: lead.id, stage: "in-discussion" })

    expect(await repos.people.get(lead.id)).toMatchObject({
      refusalReason: null,
      refusedOn: null
    })
    expect((await service.getPerson(lead.id))?.history[0]?.text).toBe(
      "Relancé, passé en En discussion"
    )
  })

  it("Projet terminé retire le projet et garde le montant dans l'historique", async () => {
    const signed = person({ type: "client", stage: "signed", amount: 5600 })
    const unpriced = person({ type: "client", stage: "signed" })
    const { service, repos } = setup({ people: [signed, unpriced] })

    await service.finishProject(signed.id)
    await service.finishProject(unpriced.id)

    expect(await repos.people.get(signed.id)).toMatchObject({
      stage: null,
      amount: null
    })
    expect((await service.getPerson(signed.id))?.history[0]?.text).toMatch(
      /^Projet terminé · 5\s600 €$/
    )
    expect((await service.getPerson(unpriced.id))?.history[0]?.text).toBe(
      "Projet terminé"
    )
    await expect(service.finishProject(signed.id)).rejects.toThrow(
      "Seul un projet signé"
    )
  })

  it("Projet terminé retire le projet et note le montant en une seule écriture", async () => {
    const signed = person({ type: "client", stage: "signed", amount: 5600 })
    const { service, repos } = setup({ people: [signed] })
    const update = vi.spyOn(repos.people, "update")

    await service.finishProject(signed.id)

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
    const { service, repos } = setup({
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

    await service.setSignatureDate(signed.id, "2026-11-28")
    await service.save({ id: signed.id, amount: 6000 })

    expect(await repos.signatures.list()).toEqual([
      expect.objectContaining({ signedOn: "2026-11-28", amount: 6000 })
    ])
  })

  it("refuse de dater une signature absente", async () => {
    const lead = person({ stage: "negotiation" })
    const orphan = person({ type: "client", stage: "signed" })
    const { service } = setup({ people: [lead, orphan] })

    await expect(service.setSignatureDate(lead.id, today)).rejects.toThrow(
      "Aucune signature"
    )
    await expect(service.setSignatureDate(orphan.id, today)).rejects.toThrow(
      "Aucune signature"
    )
    await service.save({ id: orphan.id, amount: 100 })
  })
})

describe("PersonService · Refus et abandon", () => {
  it("Pas intéressé exige un motif, sort le prospect et clôt sa relance", async () => {
    const lead = person({
      stage: "in-discussion",
      followUpReason: "Appeler",
      followUpDate: today
    })
    const { service, repos } = setup({ people: [lead] })

    await service.dropProject(lead.id, "timing")

    expect(await repos.people.get(lead.id)).toMatchObject({
      refusalReason: "timing",
      refusedOn: today,
      followUpDate: null
    })
    expect((await service.getPerson(lead.id))?.history[0]).toMatchObject({
      kind: "refused",
      text: "Pas intéressé · Timing",
      reason: "timing"
    })
    expect((await service.getToday()).total).toBe(0)
    expect((await service.getPipeline()).openCount).toBe(0)
  })

  it("Projet abandonné retire le projet d'un client, qui reste client", async () => {
    const client = person({ type: "client", stage: "negotiation", amount: 900 })
    const { service, repos } = setup({ people: [client] })

    await service.dropProject(client.id, "price")

    expect(await repos.people.get(client.id)).toMatchObject({
      type: "client",
      stage: null,
      amount: null
    })
    expect((await service.getPerson(client.id))?.history[0]?.text).toBe(
      "Projet abandonné · Prix"
    )
  })

  it("Pas intéressé sort le prospect et note le motif en une seule écriture", async () => {
    const lead = person({ stage: "negotiation" })
    const { service, repos } = setup({ people: [lead] })
    const update = vi.spyOn(repos.people, "update")

    await service.dropProject(lead.id, "price")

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
    const { service, repos } = setup({ people: [client] })
    const update = vi.spyOn(repos.people, "update")

    await service.dropProject(client.id, "timing")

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
    const { service } = setup({ people: [target] })

    await expect(service.dropProject(target.id, "other")).rejects.toThrow(
      "ne peut pas être abandonné"
    )
  })
})

describe("PersonService · Création et modification", () => {
  it("ajoute un prospect en « À contacter », sans relance par défaut", async () => {
    const { service } = setup()

    const created = await service.create({
      ...newProspect,
      company: "",
      email: "",
      source: "referral",
      referredBy: "Hugo Faure"
    })

    expect(created).toMatchObject({
      type: "prospect",
      stage: "to-contact",
      company: null,
      email: null,
      referredBy: "Hugo Faure",
      followUpDate: null,
      followUpReason: null,
      createdAt: now
    })
    expect((await service.getToday()).total).toBe(0)
    expect((await service.getPerson(created.id))?.history[0]?.text).toBe(
      "Ajouté"
    )
  })

  it("ajoute un client existant sans projet, avec « Client depuis »", async () => {
    const { service } = setup()

    const created = await service.create({
      ...newProspect,
      type: "client",
      clientSince: "2024-05",
      source: "website",
      referredBy: "ignoré"
    })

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
      const { service } = setup()

      const created = await service.create({
        ...newProspect,
        type,
        followUp,
        followUpDate: followUp === "date" ? date : undefined
      })

      expect(created).toMatchObject({
        followUpDate: date,
        followUpReason: reason
      })
    }
  )

  it("garde le motif de relance saisi", async () => {
    const { service } = setup()

    const created = await service.create({
      ...newProspect,
      followUp: "today",
      followUpReason: "Rappeler après le salon"
    })

    expect(created.followUpReason).toBe("Rappeler après le salon")
    expect((await service.getToday()).total).toBe(1)
  })

  it("ignore une date choisie absente", async () => {
    const { service } = setup()

    const created = await service.create({ ...newProspect, followUp: "date" })

    expect(created.followUpDate).toBeNull()
  })

  it("modifie les coordonnées et le note dans l'historique", async () => {
    const client = person({
      type: "client",
      stage: null,
      clientSince: "2024-05"
    })
    const lead = person({ clientSince: null })
    const { service, repos } = setup({ people: [client, lead] })

    await service.editDetails({
      id: client.id,
      firstName: "Élise",
      lastName: "Carpentier",
      email: "e@cabinet.fr",
      source: "referral",
      referredBy: "Claire",
      clientSince: ""
    })
    await service.editDetails({
      id: lead.id,
      firstName: "Léa",
      lastName: "Roy",
      phone: "0612345678",
      clientSince: "2020-01"
    })

    expect(await repos.people.get(client.id)).toMatchObject({
      firstName: "Élise",
      email: "e@cabinet.fr",
      phone: null,
      referredBy: "Claire",
      clientSince: "2024-05"
    })
    expect((await repos.people.get(lead.id))?.clientSince).toBeNull()
    expect((await service.getPerson(client.id))?.history[0]?.text).toBe(
      "Coordonnées modifiées"
    )
    await expect(
      service.editDetails({ id: "inconnu", firstName: "A", lastName: "B" })
    ).rejects.toThrow("introuvable")
  })

  it("ajoute la personne et son entrée « Ajouté » en une seule écriture", async () => {
    const { service, repos } = setup()
    const create = vi.spyOn(repos.people, "create")

    const created = await service.create(newProspect)

    expect(create).toHaveBeenCalledWith(expect.anything(), {
      date: today,
      kind: "created",
      text: "Ajouté",
      reason: null
    })
    expect(await repos.history.listByPerson(created.id)).toHaveLength(1)
  })

  it("modifie les coordonnées et leur entrée d'historique en une seule écriture", async () => {
    const lead = person({})
    const { service, repos } = setup({ people: [lead] })
    const update = vi.spyOn(repos.people, "update")

    await service.editDetails({
      id: lead.id,
      firstName: "Léa",
      lastName: "Roy",
      phone: "07 11 22 33 44"
    })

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
    expect(await repos.history.listByPerson(lead.id)).toHaveLength(1)
  })

  it("met à jour « Client depuis » d'un client quand il est saisi", async () => {
    const client = person({ type: "client", stage: null })
    const { service, repos } = setup({ people: [client] })

    await service.editDetails({
      id: client.id,
      firstName: "A",
      lastName: "B",
      phone: "0612345678",
      clientSince: "2023-02"
    })

    expect((await repos.people.get(client.id))?.clientSince).toBe("2023-02")
  })

  it("enregistre note, à savoir, montant et relance planifiée", async () => {
    const lead = person({
      stage: "in-discussion",
      followUpReason: "Ancien",
      followUpDate: "2026-12-01",
      followUpDoneOn: "2026-12-01"
    })
    const { service, repos } = setup({ people: [lead] })

    await service.save({
      id: lead.id,
      about: "Décide seule.",
      amount: 2400,
      note: "Appel, intéressée",
      followUpReason: "Envoyer le devis",
      followUpDate: "2026-12-09",
      followUpTime: "14:30"
    })
    await service.save({ id: lead.id, about: "" })

    expect(await repos.people.get(lead.id)).toMatchObject({
      about: null,
      amount: 2400,
      followUpReason: "Envoyer le devis",
      followUpDate: "2026-12-09",
      followUpTime: "14:30",
      followUpDoneOn: null
    })
    expect((await service.getPerson(lead.id))?.history[0]).toMatchObject({
      kind: "note",
      text: "Appel, intéressée"
    })
  })
})

describe("PersonService · Archivage et doublons", () => {
  it("archive puis restaure une fiche", async () => {
    const lead = person({ followUpReason: "A", followUpDate: today })
    const { service } = setup({ people: [lead] })

    await service.archive(lead.id)
    expect((await service.getToday()).total).toBe(0)
    expect(
      (await service.listPeople({ type: "prospect", filter: "archived" })).rows
    ).toHaveLength(1)
    expect((await service.getPerson(lead.id))?.archived).toBe(true)

    await service.restore(lead.id)
    expect((await service.getToday()).total).toBe(1)
    expect(
      (await service.getPerson(lead.id))?.history.map((entry) => entry.kind)
    ).toEqual(["restored", "archived"])
  })

  it("repère un doublon par téléphone, email ou nom, archivés compris", async () => {
    const phone = person({ phone: "06 12 34 56 78" })
    const email = person({ email: "Lea@Roy.fr" })
    const named = person({
      firstName: "Élise",
      lastName: "Carpentier",
      archivedAt: today
    })
    const { service } = setup({ people: [phone, email, named] })

    expect(await service.findDuplicate({ phone: "0612345678" })).toMatchObject({
      id: phone.id,
      match: "phone",
      archived: false
    })
    expect(await service.findDuplicate({ email: "lea@roy.fr" })).toMatchObject({
      id: email.id,
      match: "email"
    })
    expect(
      await service.findDuplicate({
        firstName: "elise",
        lastName: "carpentier"
      })
    ).toMatchObject({ id: named.id, match: "name", archived: true })
    expect(
      await service.findDuplicate({ phone: "0612345678", excludeId: phone.id })
    ).toBeNull()
    expect(await service.findDuplicate({ firstName: "Elise" })).toBeNull()
    expect(await service.findDuplicate({ phone: "06" })).toBeNull()
  })
})
