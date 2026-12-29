import { addFeed, type Article, type Day, defaultSettings, type TasteLink } from '@daybreak/domain'
import { describe, expect, test } from 'vitest'
import { NoNewsError, runMorning } from './runMorning.ts'
import {
  FakeFeedReader,
  FakeMessenger,
  FakeModel,
  fixedArticles,
  fixedSettings,
  MemoryEditions,
  MemoryLog,
  MemoryState,
  MemorySuggestions,
  MemoryUsage,
} from './testing/fakes.ts'

const today = '2026-12-28'
const sixAm = new Date('2026-12-27T23:03:00Z')

const article = (n: number, overrides: Partial<Article> = {}): Article => ({
  id: `https://vnexpress.net/${n}`,
  url: `https://vnexpress.net/${n}.html`,
  title: `Quốc hội bàn việc số ${n}`,
  description: `Nội dung ${n}.`,
  sourceId: 'vnexpress',
  sourceName: 'VnExpress',
  topic: 'politics',
  publishedAt: new Date('2026-12-27T03:00:00Z'),
  ...overrides,
})

function morning(
  options: { articles?: Article[]; days?: Day[]; digestDay?: Day; problems?: string[] } = {},
) {
  const ports = {
    clock: { now: () => sixAm },
    readers: [
      new FakeFeedReader('rss', options.articles ?? [article(1), article(2)], options.problems),
    ],
    articles: fixedArticles(),
    usage: new MemoryUsage(),
    settings: fixedSettings(),
    editions: new MemoryEditions(options.days),
    state: new MemoryState(options.digestDay === undefined ? {} : { digestDay: options.digestDay }),
    inbox: { load: async (): Promise<TasteLink[]> => [] },
    suggestions: new MemorySuggestions(),
    messenger: new FakeMessenger(),
    log: new MemoryLog(),
  }
  return ports
}

describe('runMorning', () => {
  test("saves today's edition of yesterday's news and sends it", async () => {
    const ports = morning()
    await runMorning(ports, 'https://paper.example.dev')
    expect(ports.editions.saved.get(today)).toMatchObject({ day: today, newsDay: '2026-12-27' })
    expect(ports.messenger.sent).toHaveLength(1)
    expect(ports.messenger.sent[0]).toContain('https://vnexpress.net/1.html')
    expect(ports.messenger.sent[0]).toContain('https://paper.example.dev')
    expect(ports.state.current.digestDay).toBe(today)
  })

  test('leaves out news from other days and repeats across sections', async () => {
    const old = article(3, { publishedAt: new Date('2026-12-26T03:00:00Z') })
    const ports = morning({ articles: [article(1), article(1, { topic: 'world' }), old] })
    await runMorning(ports)
    expect(ports.editions.saved.get(today)!.items.map(({ id }) => id)).toEqual([
      'https://vnexpress.net/1',
    ])
  })

  test('saves and sends titles without labels', async () => {
    const ports = morning({ articles: [article(1, { title: 'Pixel 11 review [Video]' })] })
    await runMorning(ports)
    expect(ports.editions.saved.get(today)!.items[0]!.title).toBe('Pixel 11 review')
    expect(ports.messenger.sent[0]).not.toContain('[Video]')
  })

  test('a later run sends nothing again, but still cleans up', async () => {
    const ports = morning({ digestDay: today, days: ['2026-12-20', today] })
    await runMorning(ports)
    expect(ports.messenger.sent).toEqual([])
    expect([...ports.editions.saved.keys()]).toEqual([today])
  })

  test('keeps seven days of editions', async () => {
    const ports = morning({ days: ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-27'] })
    await runMorning(ports)
    expect([...ports.editions.saved.keys()]).toEqual(['2026-12-22', '2026-12-27', today])
  })

  test('one broken source is logged and the rest goes out', async () => {
    const ports = morning({ problems: ['Thanh Niên / Thời sự: HTTP 503'] })
    await runMorning(ports)
    expect(ports.log.lines).toContain('warn: Thanh Niên / Thời sự: HTTP 503')
    expect(ports.log.lines.some((line) => line.includes('no reader for hacker-news'))).toBe(true)
    expect(ports.messenger.sent).toHaveLength(1)
  })

  test('learns from links on every run, and a failure there costs nothing else', async () => {
    const link: TasteLink = { url: 'https://example.com/a', want: 'more' }
    const model = new FakeModel(() => ({ links: [] }))
    const ports = { ...morning({ digestDay: today }), model, inbox: { load: async () => [link] } }
    await runMorning(ports)
    expect(ports.suggestions.saved).toHaveLength(1)

    const broken = {
      ...morning({ days: ['2026-12-20'] }),
      model,
      inbox: { load: () => Promise.reject(new Error('unreadable')) },
    }
    await runMorning(broken)
    expect(broken.messenger.sent).toHaveLength(1)
    expect(broken.log.lines).toContain('warn: learning from links: unreadable')
    expect([...broken.editions.saved.keys()]).toEqual([today])
  })

  test('reports how each source did', async () => {
    const ports = morning({ problems: ['VnExpress / Thời sự: HTTP 503'] })
    await runMorning(ports)
    const { report } = ports.state.current
    expect(report).toMatchObject({ startedAt: sixAm, finishedAt: sixAm })
    expect(report?.sources).toContainEqual({ id: 'vnexpress', articles: 2, complete: false })
  })

  test('the public log never names a source the reader added', async () => {
    const sources = addFeed([], 'https://private.example.com/rss', 'tech')
    const problems = ['private.example.com / all: HTTP 503']
    const ports = {
      ...morning({ articles: [article(1, { sourceId: sources[0]!.id })], problems }),
      settings: fixedSettings({ ...defaultSettings, sources }),
    }
    await runMorning(ports)
    expect(ports.log.lines.join()).toContain('a source the reader added has problems')
    expect(ports.log.lines.join()).not.toContain('private')
  })

  test('with no news it fails and marks nothing, so the next run tries again', async () => {
    const ports = morning({ articles: [] })
    await expect(runMorning(ports)).rejects.toThrow(NoNewsError)
    expect(ports.state.current).toEqual({})
    expect(ports.editions.saved.size).toBe(0)
  })

  test('a later run sends the edition already saved, without paying for it again', async () => {
    const offline = { messageLimit: 2000, send: () => Promise.reject(new Error('offline')) }
    const ports = { ...morning(), model: new FakeModel(() => ({})) }
    await expect(runMorning({ ...ports, messenger: offline })).rejects.toThrow('offline')
    const asked = ports.model.requests.length
    await runMorning(ports)
    expect(asked).toBeGreaterThan(0)
    expect(ports.model.requests).toHaveLength(asked)
    expect(ports.messenger.sent).toHaveLength(1)
  })

  test('a failed send keeps the edition and leaves the digest for the next run', async () => {
    const ports = {
      ...morning(),
      messenger: { messageLimit: 2000, send: () => Promise.reject(new Error('offline')) },
    }
    await expect(runMorning(ports)).rejects.toThrow('offline')
    expect(ports.editions.saved.has(today)).toBe(true)
    expect(ports.state.current.digestDay).toBeUndefined()
  })
})
