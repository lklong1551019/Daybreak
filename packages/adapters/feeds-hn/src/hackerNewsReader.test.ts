import { defaultSettings } from '@daybreak/domain'
import { expect, test } from 'vitest'
import { HackerNewsReader } from './hackerNewsReader.ts'

const source = defaultSettings.sources.find(({ kind }) => kind === 'hacker-news')!
const window = { start: new Date('2026-12-26T17:00:00Z'), end: new Date('2026-12-27T17:00:00Z') }
const hit = {
  objectID: '51074546',
  title: 'Pulling up the ladder',
  url: 'https://example.com/ladder/',
  points: 1420,
  num_comments: 610,
  created_at_i: 1798383758,
}

test('asks for the best stories of exactly that day', async () => {
  let asked = ''
  const reader = new HackerNewsReader(async (url) => {
    asked = decodeURIComponent(String(url))
    return Response.json({ hits: [hit] })
  })
  const { articles } = await reader.read(source, window)
  expect(asked).toContain('created_at_i>=1798304400,created_at_i<1798390800,points>=100')
  expect(articles).toEqual([
    {
      id: 'https://example.com/ladder',
      url: 'https://example.com/ladder/',
      title: 'Pulling up the ladder',
      description: '1420 điểm, 610 bình luận trên Hacker News.',
      sourceId: 'hacker-news',
      sourceName: 'Hacker News',
      topic: 'tech',
      publishedAt: new Date('2026-12-27T15:02:38Z'),
    },
  ])
})

test('a story without a usable link opens its discussion', async () => {
  const hits = [
    { ...hit, url: undefined },
    { ...hit, url: 'javascript:alert(1)' },
    { objectID: '1' },
  ]
  const reader = new HackerNewsReader(async () => Response.json({ hits }))
  const { articles } = await reader.read(source, window)
  const discussion = 'https://news.ycombinator.com/item?id=51074546'
  expect(articles.map(({ url }) => url)).toEqual([discussion, discussion])
})

test('an outage is a problem, not an exception', async () => {
  const reader = new HackerNewsReader(async () => new Response('', { status: 502 }))
  expect(await reader.read(source, window)).toEqual({
    articles: [],
    problems: ['Hacker News: HTTP 502'],
  })
})
