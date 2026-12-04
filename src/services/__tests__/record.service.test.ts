import { describe, expect, it } from "vite-plus/test"

import { createInMemoryRecordRepository } from "@/data/record.repository.fake"
import { createRecordService } from "@/services/record.service"
import { decodeRecordInput } from "@/services/record.validator"

const now = new Date("2026-12-03T10:00:00Z")

const complete = {
  firstName: "Ana",
  lastName: "Durand",
  email: "ana@exemple.fr",
  phone: "0601020304",
  company: "Atelier Durand"
}

describe("RecordService", () => {
  it("renvoie les quatre colonnes vides sur un kanban vide", async () => {
    const board = await createRecordService(
      createInMemoryRecordRepository(),
      now
    ).getBoard()

    expect(board).toEqual([
      { status: "prospect", label: "Prospect", records: [] },
      { status: "contact", label: "Contact", records: [] },
      { status: "negotiation", label: "Négociation", records: [] },
      { status: "won", label: "Gagné", records: [] }
    ])
  })

  it("place une fiche complète créée dans la colonne Prospect", async () => {
    const service = createRecordService(createInMemoryRecordRepository(), now)

    const created = await service.create(decodeRecordInput(complete))
    const board = await service.getBoard()

    expect(created).toEqual({
      ...complete,
      id: expect.any(String),
      status: "prospect",
      createdAt: now
    })
    expect(board.map(({ records }) => records)).toEqual([[created], [], [], []])
  })

  it("crée une fiche sans entreprise avec une entreprise nulle", async () => {
    const service = createRecordService(createInMemoryRecordRepository(), now)
    const { company: _, ...withoutCompany } = complete

    expect(
      (await service.create(decodeRecordInput(withoutCompany))).company
    ).toBeNull()
    expect(
      (await service.create(decodeRecordInput({ ...complete, company: " " })))
        .company
    ).toBeNull()
    expect((await service.getBoard())[0]?.records).toHaveLength(2)
  })
})
