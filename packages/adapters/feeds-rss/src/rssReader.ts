import type { FeedReader, FeedResult, TimeWindow } from '@daybreak/application'
import { type Article, canonicalUrl, type Section, type Source } from '@daybreak/domain'
import { type FeedEntry, parseFeed } from './parseFeed.ts'

const timeoutMillis = 20_000
const attempts = 2
/** The largest real feed is about 250 KB. */
const maxFeedBytes = 5 * 1024 * 1024

export class RssReader implements FeedReader {
  readonly kind = 'rss'
  private readonly fetch: typeof globalThis.fetch

  constructor(fetch: typeof globalThis.fetch = globalThis.fetch) {
    this.fetch = fetch
  }

  async read(source: Source, window: TimeWindow): Promise<FeedResult> {
    const results = await Promise.all(
      source.sections.map(async (section): Promise<FeedResult> => {
        try {
          const entries = parseFeed(await this.download(section.url))
          return {
            articles: entries.map((entry) => toArticle(entry, source, section)),
            problems: reachesBack(entries, window)
              ? []
              : [`${source.name} / ${section.name}: feed too short, early news may be missing`],
          }
        } catch (error) {
          const reason = error instanceof Error ? error.message : 'unknown error'
          return { articles: [], problems: [`${source.name} / ${section.name}: ${reason}`] }
        }
      }),
    )
    return {
      articles: results.flatMap(({ articles }) => articles),
      problems: results.flatMap(({ problems }) => problems),
    }
  }

  private async download(url: string | undefined): Promise<string> {
    if (url === undefined || !url.startsWith('https://')) throw new Error('needs an https address')
    for (let attempt = 1; ; attempt++) {
      try {
        const response = await this.fetch(url, {
          headers: { 'User-Agent': 'Daybreak/1.0 (personal RSS reader)' },
          signal: AbortSignal.timeout(timeoutMillis),
        })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return await readText(response)
      } catch (error) {
        if (attempt === attempts) throw error
      }
    }
  }
}

/** A busy section can push the morning's news out of its feed. */
const reachesBack = (entries: readonly FeedEntry[], { start }: TimeWindow) =>
  entries.length === 0 || entries.some(({ publishedAt }) => publishedAt <= start)

/** Stops reading at the size limit instead of holding an endless answer in memory. */
async function readText(response: Response): Promise<string> {
  const decoder = new TextDecoder()
  let size = 0
  let text = ''
  for await (const chunk of response.body ?? []) {
    size += chunk.byteLength
    if (size > maxFeedBytes) throw new Error('feed too large')
    text += decoder.decode(chunk, { stream: true })
  }
  return text + decoder.decode()
}

function toArticle(entry: FeedEntry, source: Source, section: Section): Article {
  return {
    ...entry,
    id: canonicalUrl(entry.url),
    sourceId: source.id,
    sourceName: source.name,
    topic: section.topic,
  }
}
