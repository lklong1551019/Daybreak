import {
  activeSources,
  addDays,
  type Day,
  groupStories,
  isAdded,
  publishedOn,
  type Settings,
  type Source,
  type SourceReport,
  startOfDay,
  type Story,
  uniqueArticles,
  withoutHidden,
  withoutLabels,
} from '@daybreak/domain'
import type { FeedReader, FeedResult, TimeWindow } from './ports.ts'

export interface CollectedNews {
  readonly stories: readonly Story[]
  /** Articles published that day, before hiding and grouping. */
  readonly articleCount: number
  readonly sources: readonly SourceReport[]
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
    activeSources(settings.sources).map(async (source) => ({
      source,
      ...(await readSource(readers, source, window)),
    })),
  )
  const all = uniqueArticles(results.flatMap(({ articles }) => articles))
  const ofTheDay = publishedOn(all, newsDay).map((article) => ({
    ...article,
    title: withoutLabels(article.title),
  }))
  return {
    stories: groupStories(withoutHidden(ofTheDay, settings.taste)),
    articleCount: ofTheDay.length,
    sources: results.map(({ source, articles, problems }) => ({
      id: source.id,
      articles: publishedOn(uniqueArticles(articles), newsDay).length,
      complete: problems.length === 0,
    })),
    problems: results.flatMap(({ source, problems }) =>
      // Logs are public, and a feed the reader added says something about the reader.
      isAdded(source) && problems.length > 0
        ? ['a source the reader added has problems']
        : problems,
    ),
  }
}

async function readSource(
  readers: readonly FeedReader[],
  source: Source,
  window: TimeWindow,
): Promise<FeedResult> {
  const reader = readers.find(({ kind }) => kind === source.kind)
  if (reader) return reader.read(source, window)
  return { articles: [], problems: [`${source.name}: no reader for ${source.kind}`] }
}
