import { addDays, type Day } from './day.ts'
import type { Edition, EditionItem } from './edition.ts'
import { daysKept } from './retention.ts'

/** What the reader did with one item of one edition. */
export interface ReadingMark {
  readonly day: Day
  readonly id: string
  readonly read: boolean
  readonly later: boolean
}

export interface ReadingChange {
  readonly day: Day
  readonly id: string
  readonly read?: boolean
  readonly later?: boolean
}

/** Applies one change, and drops the marks whose news has expired. */
export function markItem(
  marks: readonly ReadingMark[],
  { day, id, ...change }: ReadingChange,
  today: Day,
): ReadingMark[] {
  const isSame = (mark: ReadingMark) => mark.day === day && mark.id === id
  const before = marks.find(isSame) ?? { day, id, read: false, later: false }
  const after = { ...before, ...change }
  const oldestKept = addDays(today, 1 - daysKept)
  return [...marks.filter((mark) => !isSame(mark)), after].filter(
    (mark) => mark.day >= oldestKept && (mark.read || mark.later),
  )
}

export const markOf = (
  marks: readonly ReadingMark[],
  day: Day,
  id: string,
): ReadingMark | undefined => marks.find((mark) => mark.day === day && mark.id === id)

export interface SavedItem {
  readonly day: Day
  readonly item: EditionItem
}

/** The items put aside for later, newest edition first. */
export function savedItems(
  editions: readonly Edition[],
  marks: readonly ReadingMark[],
): SavedItem[] {
  return editions
    .toSorted((a, b) => b.day.localeCompare(a.day))
    .flatMap(({ day, items }) =>
      items.filter(({ id }) => markOf(marks, day, id)?.later).map((item) => ({ day, item })),
    )
}
