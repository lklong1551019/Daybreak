import {
  activeSources,
  addDays,
  type Article,
  type Day,
  groupStories,
  publishedOn,
  type Settings,
  startOfDay,
  type Story,
  uniqueArticles,
  withoutHidden,
  withoutLabels,
} from '@daybreak/domain'
import type { FeedReader, FeedResult } from './ports.ts'

export interface CollectedNews {
  readonly stories: readonly Story[]
  /** Articles published that day, before hiding and grouping. */
  readonly articleCount: number
  readonly problems: readonly string[]
}

/** Everything the enabled sources published on `newsDay` that the reader has not hidden. */
export async function collectNews(
  readers: readonly FeedReader[],
  settings: Settings,
  newsDay: Day,
): Promise<CollectedNews> {
  const window = { start: startOfDay(newsDay), end: startOfDay(addDays(newsDay, 1)) }
  const results = await Promise.all(
    activeSources(settings.sources).map(async (source): Promise<FeedResult> => {
      const reader = readers.find(({ kind }) => kind === source.kind)
      if (!reader)
        return { articles: [], problems: [`${source.name}: no reader for ${source.kind}`] }
      return reader.read(source, window)
    }),
  )
  const all: Article[] = results
    .flatMap(({ articles }) => articles)
    .map((article) => ({ ...article, title: withoutLabels(article.title) }))
  const ofTheDay = publishedOn(uniqueArticles(all), newsDay)
  return {
    stories: groupStories(withoutHidden(ofTheDay, settings.taste)),
    articleCount: ofTheDay.length,
    problems: results.flatMap(({ problems }) => problems),
  }
}
