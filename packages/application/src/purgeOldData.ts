import { type Day, expiredDays } from '@daybreak/domain'
import type { EditionStore } from './ports.ts'

/** Permanently deletes editions older than the days kept, and returns which. */
export async function purgeOldData(editions: EditionStore, today: Day): Promise<Day[]> {
  const expired = expiredDays(await editions.days(), today)
  for (const day of expired) await editions.delete(day)
  return expired
}
