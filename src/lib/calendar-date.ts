const pad = (value: number) => String(value).padStart(2, "0")

function fromParts(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`
}

function toUtc(date: string): number {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number)
  return Date.UTC(year, month - 1, day)
}

export function localDate(now: Date): string {
  return fromParts(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

export function addDays(date: string, days: number): string {
  const shifted = new Date(toUtc(date) + days * 86_400_000)
  return fromParts(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + 1,
    shifted.getUTCDate()
  )
}

export function nextWeekday(date: string, weekday: number): string {
  const current = new Date(toUtc(date)).getUTCDay()
  return addDays(date, ((weekday - current + 6) % 7) + 1)
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000)
}

export function monthOf(date: string): string {
  return date.slice(0, 7)
}

export function yearOf(date: string): string {
  return date.slice(0, 4)
}

export function monthIndexOf(date: string): number {
  return Number(date.slice(5, 7)) - 1
}

export function dateIn(year: string, monthIndex: number, day: number): string {
  return fromParts(Number(year), monthIndex + 1, day)
}
