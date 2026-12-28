import type { FeedReader, FeedResult, TimeWindow } from '@daybreak/application'
import { type Article, canonicalUrl, type Section, type Source } from '@daybreak/domain'

const endpoint = 'https://hn.algolia.com/api/v1/search'
const timeoutMillis = 20_000
/** Enough votes that a story was on the front page for a while: about 30 stories a day. */
const minPoints = 100
const maxStories = 30

interface Hit {
  readonly objectID: string
  readonly title?: string
  readonly url?: string
  readonly points?: number
  readonly num_comments?: number
  readonly created_at_i?: number
}

/** Hacker News through its public search API, which can ask for one day's best stories. */
export class HackerNewsReader implements FeedReader {
  readonly kind = 'hacker-news'
  private readonly fetch: typeof globalThis.fetch

  constructor(fetch: typeof globalThis.fetch = globalThis.fetch) {
    this.fetch = fetch
  }

  async read(source: Source, window: TimeWindow): Promise<FeedResult> {
    const section = source.sections[0]
    if (!section) return { articles: [], problems: [] }
    try {
      const hits = await this.search(window)
      return { articles: hits.flatMap((hit) => toArticle(hit, source, section)), problems: [] }
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'unknown error'
      return { articles: [], problems: [`${source.name}: ${reason}`] }
    }
  }

  private async search({ start, end }: TimeWindow): Promise<Hit[]> {
    const seconds = (date: Date) => Math.floor(date.getTime() / 1000)
    const query = new URLSearchParams({
      tags: 'story',
      hitsPerPage: String(maxStories),
      numericFilters: [
        `created_at_i>=${seconds(start)}`,
        `created_at_i<${seconds(end)}`,
        `points>=${minPoints}`,
      ].join(','),
    })
    const response = await this.fetch(`${endpoint}?${query}`, {
      signal: AbortSignal.timeout(timeoutMillis),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const { hits } = (await response.json()) as { hits?: Hit[] }
    return hits ?? []
  }
}

function toArticle(hit: Hit, source: Source, section: Section): Article[] {
  if (!hit.title || !hit.created_at_i) return []
  // A question to the community has no outside link: its discussion is the story.
  const discussion = `https://news.ycombinator.com/item?id=${encodeURIComponent(hit.objectID)}`
  const url =
    hit.url && /^https?:\/\//.test(hit.url) && URL.canParse(hit.url) ? hit.url : discussion
  return [
    {
      id: canonicalUrl(url),
      url,
      title: hit.title,
      description: `${hit.points ?? 0} điểm, ${hit.num_comments ?? 0} bình luận trên Hacker News.`,
      sourceId: source.id,
      sourceName: source.name,
      topic: section.topic,
      publishedAt: new Date(hit.created_at_i * 1000),
    },
  ]
}
