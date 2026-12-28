import type { RankedStory, Topic } from './article.ts'
import type { Day } from './day.ts'
import { shorten } from './text.ts'

export interface EditionItem {
  readonly id: string
  readonly title: string
  readonly summary: string
  /** One sentence for the digest. Without it, the digest cuts the summary to fit. */
  readonly brief?: string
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

export type Summary = Required<Pick<EditionItem, 'summary' | 'brief'>>

const summaryLimit = 400
const briefLimit = 140

/** Text a model wrote, cut to size. Undefined when empty or with a link: links come from feeds only. */
export function tidySummary({ summary, brief }: Summary): Summary | undefined {
  const texts = [summary, brief]
  if (texts.some((text) => text.trim() === '' || /https?:|www\./i.test(text))) return undefined
  return { summary: shorten(summary, summaryLimit), brief: shorten(brief, briefLimit) }
}

export function makeEdition(
  day: Day,
  newsDay: Day,
  createdAt: Date,
  stories: readonly RankedStory[],
  summaries: ReadonlyMap<string, Summary> = new Map(),
): Edition {
  const items = stories.map((story) => makeItem(story, summaries.get(story.article.id)))
  return { day, newsDay, createdAt, items }
}

function makeItem({ article, alsoIn, topic, reason }: RankedStory, summary?: Summary): EditionItem {
  return {
    id: article.id,
    title: article.title,
    ...(summary ?? { summary: shorten(article.description, summaryLimit) }),
    url: article.url,
    sourceName: article.sourceName,
    topic,
    reason,
    publishedAt: article.publishedAt,
    ...(article.imageUrl === undefined ? {} : { imageUrl: article.imageUrl }),
    alsoIn: alsoIn.map(({ sourceName, url }) => ({ sourceName, url })),
  }
}
