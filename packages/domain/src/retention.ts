import { addDays, type Day } from './day.ts'

export const daysKept = 7

/** More than this at once means a bad clock or a misread date, and deletion is permanent. */
export const maxDaysPurged = 2 * daysKept

export class TooManyExpiredError extends Error {
  readonly count: number
  constructor(count: number) {
    super(`refusing to delete ${count} days at once (limit ${maxDaysPurged})`)
    this.name = 'TooManyExpiredError'
    this.count = count
  }
}

/** The stored days to delete, keeping today and the six days before it. */
export function expiredDays(stored: readonly Day[], today: Day): Day[] {
  const oldestKept = addDays(today, 1 - daysKept)
  const expired = [...new Set(stored)].filter((day) => day < oldestKept).sort()
  if (expired.length > maxDaysPurged) throw new TooManyExpiredError(expired.length)
  return expired
}
