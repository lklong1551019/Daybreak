import type { RankedStory, Topic } from './article.ts'
import type { Day } from './day.ts'
import { shorten } from './text.ts'

export interface EditionItem {
  readonly id: string
  readonly title: string
  readonly summary: string
  readonly url: string
  readonly sourceName: string
  readonly topic: Topic
  readonly reason: string
  readonly publishedAt: Date
  readonly imageUrl?: string
  readonly alsoIn: readonly { readonly sourceName: string; readonly url: string }[]
}

/** One morning's paper: finished and in order, so the apps only have to show it. */
export interface Edition {
  /** The morning it comes out. */
  readonly day: Day
  /** The day its news is from: the day before. */
  readonly newsDay: Day
  readonly createdAt: Date
  readonly items: readonly EditionItem[]
}

const summaryLimit = 400

export function makeEdition(
  day: Day,
  newsDay: Day,
  createdAt: Date,
  stories: readonly RankedStory[],
): Edition {
  return { day, newsDay, createdAt, items: stories.map(makeItem) }
}

function makeItem({ article, alsoIn, topic, reason }: RankedStory): EditionItem {
  return {
    id: article.id,
    title: article.title,
    summary: shorten(article.description, summaryLimit),
    url: article.url,
    sourceName: article.sourceName,
    topic,
    reason,
    publishedAt: article.publishedAt,
    ...(article.imageUrl === undefined ? {} : { imageUrl: article.imageUrl }),
    alsoIn: alsoIn.map(({ sourceName, url }) => ({ sourceName, url })),
  }
}
