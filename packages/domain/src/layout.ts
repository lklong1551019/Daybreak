import type { Topic } from './article.ts'
import type { Edition, EditionItem } from './edition.ts'
import { words } from './text.ts'

const wordsPerMinute = 200

export interface TopicGroup {
  readonly topic: Topic
  readonly items: readonly EditionItem[]
}

/** The best story on its own, the rest under their topics, best topic first. */
export interface PageLayout {
  readonly lead: EditionItem | undefined
  readonly groups: readonly TopicGroup[]
}

export function layOut({ items }: Edition): PageLayout {
  const [lead, ...rest] = items
  const groups = [...Map.groupBy(rest, ({ topic }) => topic)]
  return { lead, groups: groups.map(([topic, grouped]) => ({ topic, items: grouped })) }
}

export function readingMinutes({ items }: Edition): number {
  const count = items.reduce(
    (total, { title, summary }) => total + words(title).length + words(summary).length,
    0,
  )
  return Math.max(1, Math.round(count / wordsPerMinute))
}
