import { describe, expect, it } from "vite-plus/test"

import {
  addDays,
  dateIn,
  daysBetween,
  localDate,
  monthIndexOf,
  monthOf,
  nextWeekday,
  yearOf
} from "@/lib/calendar-date"

describe("calendar-date", () => {
  it("donne le jour local de l'utilisateur", () => {
    expect(localDate(new Date(2026, 11, 4, 23, 30))).toBe("2026-12-04")
  })

  it("ajoute des jours en changeant de mois et d'année", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28")
  })

  it("trouve le prochain jour de semaine, strictement après la date", () => {
    expect(nextWeekday("2026-12-04", 1)).toBe("2026-12-07")
    expect(nextWeekday("2026-12-04", 4)).toBe("2026-12-10")
    expect(nextWeekday("2026-12-07", 1)).toBe("2026-12-14")
  })

  it("compte les jours entre deux dates", () => {
    expect(daysBetween("2026-12-04", "2026-12-09")).toBe(5)
    expect(daysBetween("2026-12-04", "2026-12-01")).toBe(-3)
  })

  it("découpe le mois, l'année et l'indice du mois", () => {
    expect(monthOf("2026-12-04")).toBe("2026-12")
    expect(yearOf("2026-12-04")).toBe("2026")
    expect(monthIndexOf("2026-03-04")).toBe(2)
    expect(dateIn("2026", 2, 9)).toBe("2026-03-09")
  })
})
