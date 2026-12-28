import { describe, expect, it } from 'vitest'
import type { Topic } from './article.ts'
import type { Edition } from './edition.ts'
import { layOut, readingMinutes } from './layout.ts'

const edition = (topics: Topic[], summary = ''): Edition => ({
  day: '2026-12-28',
  newsDay: '2026-12-27',
  createdAt: new Date(0),
  items: topics.map((topic, index) => ({
    id: String(index),
    title: 'Tin',
    summary,
    url: 'https://example.com',
    sourceName: 'Paper',
    topic,
    reason: '',
    publishedAt: new Date(0),
    alsoIn: [],
  })),
})

describe('layOut', () => {
  it('leads with the best story and groups the rest by topic, in order', () => {
    const { lead, groups } = layOut(edition(['android', 'politics', 'android', 'politics']))
    expect(lead?.id).toBe('0')
    expect(groups.map(({ topic, items }) => [topic, items.map(({ id }) => id)])).toEqual([
      ['politics', ['1', '3']],
      ['android', ['2']],
    ])
  })

  it('has no lead when the edition is empty', () => {
    expect(layOut(edition([]))).toEqual({ lead: undefined, groups: [] })
  })
})

describe('readingMinutes', () => {
  it('counts titles and summaries, and is never zero', () => {
    expect(readingMinutes(edition(['tech']))).toBe(1)
    expect(readingMinutes(edition(['tech', 'tech'], 'từ '.repeat(299)))).toBe(3)
  })
})
