import type { Article, Story } from './article.ts'
import { words } from './text.ts'

const trackingParameter = /^(utm_.*|fbclid|gclid|ref|source|cmpid)$/i

/** The address without what only tracks the reader, so one article is one id. */
export function canonicalUrl(address: string): string {
  const url = new URL(address)
  url.hash = ''
  url.protocol = 'https:'
  url.hostname = url.hostname.replace(/^www\./, '')
  for (const name of [...url.searchParams.keys()]) {
    if (trackingParameter.test(name)) url.searchParams.delete(name)
  }
  url.searchParams.sort()
  return url.toString().replace(/\/$/, '')
}

/** Keeps the first copy of each article: a paper often lists one in several sections. */
export function uniqueArticles(articles: readonly Article[]): Article[] {
  const byId = new Map<string, Article>()
  for (const article of articles) {
    if (!byId.has(article.id)) byId.set(article.id, article)
  }
  return [...byId.values()]
}

/** Two titles sharing at least this part of their words tell the same story. */
const sameStoryThreshold = 0.5

/** Groups one story told by several papers; two articles of one paper stay apart. */
export function groupStories(articles: readonly Article[]): Story[] {
  const groups: { article: Article; alsoIn: Article[]; titleWords: Set<string> }[] = []
  for (const article of articles) {
    const titleWords = new Set(words(article.title))
    const match = groups.find(
      (group) =>
        ![group.article, ...group.alsoIn].some((other) => other.sourceId === article.sourceId) &&
        overlap(group.titleWords, titleWords) >= sameStoryThreshold,
    )
    if (match) match.alsoIn.push(article)
    else groups.push({ article, alsoIn: [], titleWords })
  }
  return groups.map(({ article, alsoIn }) => ({ article, alsoIn }))
}

/** Shared words over all words (Jaccard index). */
function overlap(a: Set<string>, b: Set<string>): number {
  const all = a.union(b).size
  return all === 0 ? 0 : a.intersection(b).size / all
}
