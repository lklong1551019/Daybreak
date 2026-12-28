/** A calendar day in Vietnam, as `2026-12-28`. Sorts as text. */
export type Day = string

// Vietnam is UTC+7 all year, with no daylight saving, so a fixed offset is exact.
const offsetMillis = 7 * 60 * 60 * 1000
const dayMillis = 24 * 60 * 60 * 1000

export function dayOf(instant: Date): Day {
  return new Date(instant.getTime() + offsetMillis).toISOString().slice(0, 10)
}

export function startOfDay(day: Day): Date {
  return new Date(Date.parse(`${day}T00:00:00Z`) - offsetMillis)
}

export function addDays(day: Day, count: number): Day {
  return dayOf(new Date(startOfDay(day).getTime() + count * dayMillis))
}

export function isDay(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const millis = Date.parse(`${text}T00:00:00Z`)
  return !Number.isNaN(millis) && new Date(millis).toISOString().startsWith(text)
}

/** `27/12`, as a Vietnamese reader writes it. */
export function shortDay(day: Day): string {
  const [, month, date] = day.split('-')
  return `${date}/${month}`
}
