import type { Article, RankedStory } from '../article.ts'

/** Test data: a valid article, with only what a test cares about spelled out. */
export function anArticle(overrides: Partial<Article> = {}): Article {
  const url = overrides.url ?? 'https://example.com/a'
  return {
    id: url,
    url,
    title: 'Một tiêu đề',
    description: 'Một mô tả.',
    sourceId: 'vnexpress',
    sourceName: 'VnExpress',
    topic: 'world',
    publishedAt: new Date('2026-12-27T05:00:00Z'),
    ...overrides,
  }
}

export function aStory(overrides: Partial<RankedStory> = {}): RankedStory {
  const article = overrides.article ?? anArticle()
  return { article, alsoIn: [], score: 5, topic: article.topic, reason: 'Lý do', ...overrides }
}
