import { describe, expect, it } from "vite-plus/test"

import type { HistoryEntry } from "@/data/history-entry.repository"
import type { Signature } from "@/data/signature.repository"
import {
  person,
  testRuntime,
  today
} from "@/services/__tests__/person-fixtures"
import { getDashboard } from "@/services/dashboard.service"
import {
  archivePerson,
  dropProject,
  finishProject,
  moveStage,
  savePerson,
  setSignatureDate
} from "@/services/person.service"

const signature = (
  personId: string,
  signedOn: string,
  amount: number | null,
  source: Signature["source"]
): Signature => ({
  id: `${personId}-${signedOn}`,
  personId,
  signedOn,
  amount,
  source
})

const refusal = (
  personId: string,
  date: string,
  kind: "refused" | "abandoned" | "note",
  reason: HistoryEntry["reason"]
): HistoryEntry => ({
  id: `${personId}-${date}-${kind}`,
  personId,
  date,
  kind,
  text: "",
  reason
})

describe("DashboardService", () => {
  it("compte toujours les signatures et refus d'une personne archivée", async () => {
    const signed = person({
      type: "client",
      stage: "signed",
      amount: 3000,
      source: "website"
    })
    const refused = person({ refusalReason: "competitor", source: "website" })
    const run = testRuntime({
      people: [signed, refused],
      signatures: [signature(signed.id, today, 3000, "website")],
      history: [refusal(refused.id, today, "refused", "competitor")]
    })
    const before = await run(getDashboard)

    await run(archivePerson(signed.id))
    await run(archivePerson(refused.id))
    const dashboard = await run(getDashboard)

    expect(dashboard).toEqual(before)
    expect(dashboard.month).toMatchObject({
      signed: { amount: 3000, count: 1 },
      signingRate: { percent: 50, signed: 1, refused: 1 }
    })
    expect(dashboard.sources.rows).toEqual([
      {
        source: "website",
        amount: 3000,
        signed: 1,
        refused: 1,
        rate: 50,
        open: 0
      }
    ])
    expect(dashboard.sources.reasons).toEqual([
      { reason: "competitor", count: 1 }
    ])
    expect(dashboard.year).toMatchObject({ total: 3000, count: 1 })
  })

  it("calcule les chiffres du mois, des sources et de l'année", async () => {
    const referral = person({
      type: "client",
      stage: "signed",
      amount: 5600,
      source: "referral"
    })
    const linkedin = person({
      source: "linkedin",
      stage: "negotiation",
      amount: 4800
    })
    const big = person({ stage: "in-discussion", amount: 9000, source: null })
    const small = person({ stage: "in-discussion", amount: 100 })
    const tiny = person({ stage: "to-contact", amount: 50 })
    const unpriced = person({ stage: "to-contact" })
    const late = person({
      stage: "to-contact",
      followUpReason: "Relancer",
      followUpDate: "2026-12-01"
    })
    const lateArchived = person({
      followUpReason: "X",
      followUpDate: "2026-12-01",
      archivedAt: today
    })
    const lateRefused = person({
      followUpReason: "X",
      followUpDate: "2026-12-01",
      refusalReason: "price"
    })
    const run = testRuntime({
      people: [
        referral,
        linkedin,
        big,
        small,
        tiny,
        unpriced,
        late,
        lateArchived,
        lateRefused
      ],
      signatures: [
        signature(referral.id, "2026-12-02", 5600, "referral"),
        signature(referral.id, "2026-03-12", 2400, "referral"),
        signature(linkedin.id, "2026-03-20", 1000, "linkedin"),
        signature(linkedin.id, "2026-05-01", null, null),
        signature(referral.id, "2025-12-12", 9999, "referral")
      ],
      history: [
        refusal(linkedin.id, "2026-04-15", "refused", "price"),
        refusal(big.id, "2026-06-15", "abandoned", "timing"),
        refusal(linkedin.id, "2026-07-15", "refused", "price"),
        refusal(linkedin.id, "2025-07-15", "refused", "price"),
        refusal(linkedin.id, "2026-07-15", "note", null),
        refusal("ghost", "2026-08-15", "refused", "no-answer")
      ]
    })

    const dashboard = await run(getDashboard)

    expect(dashboard.month).toMatchObject({
      signed: { amount: 5600, count: 1 },
      atStake: { amount: 13950, count: 6 },
      overdue: 1,
      signingRate: { percent: 50, signed: 4, refused: 4 },
      byStage: [
        { stage: "to-contact", amount: 50, count: 3 },
        { stage: "in-discussion", amount: 9100, count: 2 },
        { stage: "negotiation", amount: 4800, count: 1 }
      ]
    })
    expect(dashboard.month.biggest.map((row) => row.id)).toEqual([
      big.id,
      linkedin.id,
      small.id,
      tiny.id
    ])

    expect(dashboard.sources.rows).toEqual([
      {
        source: "referral",
        amount: 8000,
        signed: 2,
        refused: 0,
        rate: 100,
        open: 0
      },
      {
        source: "linkedin",
        amount: 1000,
        signed: 1,
        refused: 2,
        rate: 33,
        open: 1
      },
      {
        source: "other",
        amount: 0,
        signed: 1,
        refused: 2,
        rate: 33,
        open: 5
      }
    ])
    expect(dashboard.sources.topSource?.source).toBe("referral")
    expect(dashboard.sources.bestRate?.source).toBe("referral")
    expect(dashboard.sources.worstRate?.rate).toBe(33)
    expect(dashboard.sources.reasons).toEqual([
      { reason: "price", count: 2 },
      { reason: "timing", count: 1 },
      { reason: "no-answer", count: 1 }
    ])
    expect(dashboard.sources.refusals).toBe(4)

    expect(dashboard.year).toMatchObject({
      year: "2026",
      total: 9000,
      count: 4,
      average: 750,
      averageBasket: 2250,
      currentMonth: 11,
      bestMonth: { monthIndex: 11, amount: 5600 }
    })
    expect(dashboard.year.months[2]).toEqual({ monthIndex: 2, amount: 3400 })
    expect(dashboard.year.monthsWithout).toEqual([
      0, 1, 3, 4, 5, 6, 7, 8, 9, 10
    ])
  })

  it("reste lisible sans aucune donnée", async () => {
    const dashboard = await testRuntime()(getDashboard)

    expect(dashboard.month.signingRate.percent).toBeNull()
    expect(dashboard.sources).toMatchObject({
      rows: [],
      topSource: null,
      bestRate: null,
      worstRate: null,
      reasons: []
    })
    expect(dashboard.year).toMatchObject({
      total: 0,
      average: 0,
      averageBasket: 0,
      bestMonth: null
    })
  })
})

describe("DashboardService · refus", () => {
  it("« Pas intéressé » et « Projet abandonné » comptent comme refus dans le taux, la source et le motif", async () => {
    const prospect = person({
      stage: "in-discussion",
      amount: 800,
      source: "trade-show"
    })
    const client = person({
      type: "client",
      stage: "negotiation",
      amount: 1200,
      source: "trade-show"
    })
    const signed = person({ stage: "negotiation", amount: 2000 })
    const run = testRuntime({ people: [prospect, client, signed] })
    await run(moveStage({ id: signed.id, stage: "signed" }))
    const before = await run(getDashboard)

    await run(dropProject({ id: prospect.id, reason: "competitor" }))
    await run(dropProject({ id: client.id, reason: "price" }))
    const after = await run(getDashboard)

    expect(before.month.signingRate).toEqual({
      percent: 100,
      signed: 1,
      refused: 0
    })
    expect(before.month.atStake).toEqual({ amount: 2000, count: 2 })
    expect(after.month.signingRate).toEqual({
      percent: 33,
      signed: 1,
      refused: 2
    })
    expect(after.month.atStake).toEqual({ amount: 0, count: 0 })
    expect(
      after.sources.rows.find((row) => row.source === "trade-show")
    ).toMatchObject({ signed: 0, refused: 2, rate: 0 })
    expect(after.sources.reasons).toEqual([
      { reason: "price", count: 1 },
      { reason: "competitor", count: 1 }
    ])
  })
})

describe("DashboardService · signatures", () => {
  it("une signature dont la date change compte dans le nouveau mois", async () => {
    const lead = person({ stage: "negotiation", amount: 1234 })
    const run = testRuntime({ people: [lead] })

    await run(moveStage({ id: lead.id, stage: "signed" }))
    const signedToday = (await run(getDashboard)).year.months
    await run(setSignatureDate({ id: lead.id, signedOn: "2026-10-15" }))
    const moved = await run(getDashboard)

    expect(signedToday[11]?.amount).toBe(1234)
    expect(moved.year.months[11]?.amount).toBe(0)
    expect(moved.year.months[9]?.amount).toBe(1234)
    expect(moved.month.signed).toEqual({ amount: 0, count: 0 })
  })

  it("un projet terminé puis un nouveau projet gardent l'ancienne signature comptée", async () => {
    const lead = person({ stage: "negotiation", amount: 1700 })
    const run = testRuntime({ people: [lead] })

    await run(moveStage({ id: lead.id, stage: "signed" }))
    await run(finishProject(lead.id))
    await run(savePerson({ id: lead.id, stage: "in-discussion", amount: 300 }))

    const afterNewProject = await run(getDashboard)
    expect(afterNewProject.year).toMatchObject({ total: 1700, count: 1 })
    expect(afterNewProject.month.signed).toEqual({ amount: 1700, count: 1 })

    await run(moveStage({ id: lead.id, stage: "signed" }))
    expect((await run(getDashboard)).year).toMatchObject({
      total: 2000,
      count: 2
    })
  })
})
