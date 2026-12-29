import { defaultSettings, type Story, type Taste, type UsageRecord } from '@daybreak/domain'
import { describe, expect, test } from 'vitest'
import { buildEdition } from './buildEdition.ts'
import { MeteredModel } from './meteredModel.ts'
import type { ModelRequest } from './ports.ts'
import { FakeModel, fixedArticles, MemoryLog, MemoryUsage } from './testing/fakes.ts'

const today = '2026-12-28'
const clock = { now: () => new Date('2026-12-27T23:03:00Z') }
const isRanking = ({ system }: ModelRequest) => system.includes('Topic weights')

const stories = (count: number): Story[] =>
  Array.from({ length: count }, (_, i) => ({
    article: {
      id: `id-${i + 1}`,
      url: `https://example.com/${i + 1}`,
      title: `Tin ${i + 1}`,
      description: `Mô tả ${i + 1}.`,
      sourceId: 'vnexpress',
      sourceName: 'VnExpress',
      topic: 'world',
      // Newest first, so the rules and the numbers in the prompt keep this order.
      publishedAt: new Date(Date.parse('2026-12-27T12:00:00Z') - i * 60_000),
    },
    alsoIn: [],
  }))

const pick = (n: number, score = 5, topic = 'tech') => ({ n, score, topic, reason: `Lý do ${n}` })
const fivePicks = [pick(3, 9), pick(1, 8), pick(2, 7), pick(5, 6, 'world'), pick(4, 5, 'world')]
const summary = (n: number) => ({
  n,
  readable: true,
  brief: `Câu ${n}.`,
  summary: `Tóm tắt ${n}.`,
})

interface Situation {
  count?: number
  records?: UsageRecord[]
  text?: string
  imageUrl?: string
  taste?: Taste
}

async function build(
  reply: (request: ModelRequest) => unknown,
  { count = 8, records = [], text = '', imageUrl, taste = defaultSettings.taste }: Situation = {},
) {
  const model = new FakeModel(reply)
  const usage = new MemoryUsage(records)
  const log = new MemoryLog()
  const edition = await buildEdition(
    stories(count),
    taste,
    { day: today, newsDay: '2026-12-27' },
    {
      clock,
      log,
      articles: fixedArticles(text, imageUrl),
      model: new MeteredModel(model, usage, clock),
    },
  )
  return { items: edition.items, requests: model.requests, usage, log }
}

describe('buildEdition with a model', () => {
  test('orders by its scores and uses its words', async () => {
    const { items, usage } = await build((request) =>
      isRanking(request) ? { picks: fivePicks } : { summaries: [1, 2, 3, 4, 5].map(summary) },
    )
    expect(items.map(({ title }) => title)).toEqual(['Tin 3', 'Tin 1', 'Tin 2', 'Tin 5', 'Tin 4'])
    expect(items[0]).toMatchObject({ reason: 'Lý do 3', topic: 'tech', brief: 'Câu 1.' })
    expect(usage.records.map(({ step, requests }) => [step, requests])).toEqual([
      ['rank', 1],
      ['summarize', 1],
    ])
  })

  test('sums up from the article, or from the description when there is no text', async () => {
    const reply = (request: ModelRequest) =>
      isRanking(request) ? { picks: fivePicks } : { summaries: [] }
    const read = await build(reply, { text: 'Nội dung bài.' })
    expect(read.requests[1]!.prompt).toContain('### 1. Tin 3\nNội dung bài.')
    const unread = await build(reply)
    expect(unread.requests[1]!.prompt).toContain('### 1. Tin 3\nMô tả 3.')
    expect(unread.items[0]!.summary).toBe('Mô tả 3.')
  })

  test("takes the page's picture when the feed had none", async () => {
    const imageUrl = 'https://example.com/shared.jpg'
    const wall = { ...summary(1), readable: false }
    const { items } = await build(
      (request) => (isRanking(request) ? { picks: fivePicks } : { summaries: [wall] }),
      { imageUrl },
    )
    expect(items.map((item) => item.imageUrl)).toEqual([...Array(4).fill(imageUrl), undefined])
  })

  test('a page that tells nothing goes last, with the description instead of a summary', async () => {
    const wall = { ...summary(1), readable: false, summary: 'Trang chỉ báo chưa bật JavaScript.' }
    const { items } = await build((request) =>
      isRanking(request)
        ? { picks: fivePicks }
        : { summaries: [wall, ...[2, 3, 4, 5].map(summary)] },
    )
    expect(items.map(({ title }) => title)).toEqual(['Tin 1', 'Tin 2', 'Tin 5', 'Tin 4', 'Tin 3'])
    expect(items.at(-1)).toMatchObject({ summary: 'Mô tả 3.' })
    expect(items.at(-1)).not.toHaveProperty('brief')
  })

  test('ignores numbers it made up, repeats, and hidden topics', async () => {
    const { topics } = defaultSettings.taste
    const { items } = await build(
      () => ({
        picks: [...fivePicks, pick(3), pick(99), pick(0), pick(6, 10, 'other')],
        summaries: [],
      }),
      { taste: { ...defaultSettings.taste, topics: { ...topics, other: 0 } } },
    )
    expect(items).toHaveLength(5)
  })

  test.each([
    ['too few picks', { picks: [pick(1)] }, 'too few stories picked'],
    ['a wrong shape', { picks: 'private words' }, 'the rank answer has the wrong shape'],
  ])('falls back to the rules on %s', async (_name, answer, problem) => {
    const { items, log } = await build((request) =>
      isRanking(request) ? answer : { summaries: [] },
    )
    expect(items[0]!.reason).toBe('Thuộc chủ đề bạn theo dõi')
    expect(log.lines).toContain(`warn: language model: ${problem}`)
  })

  test('one failed batch of summaries leaves the others', async () => {
    let batches = 0
    const topics = ['tech', 'world', 'science']
    const { items } = await build(
      (request) => {
        if (isRanking(request))
          return { picks: Array.from({ length: 12 }, (_, i) => pick(i + 1, 9, topics[i % 3])) }
        batches += 1
        return batches === 1 ? {} : { summaries: [summary(1)] }
      },
      { count: 12 },
    )
    expect(items).toHaveLength(12)
    expect(items.map(({ brief }) => brief).filter(Boolean)).toEqual(['Câu 1.'])
  })

  test('at the daily limit it asks nothing and still makes an edition', async () => {
    const spent = { inputTokens: 100_000, outputTokens: 0, estimatedCostUsd: 0.2 }
    const { items, requests, log } = await build(() => ({}), {
      records: [{ day: today, step: 'rank', requests: 3, ...spent }],
    })
    expect(requests).toEqual([])
    expect(items.length).toBeGreaterThan(0)
    expect(log.lines).toContain('warn: language model: daily token limit reached')
  })
})
