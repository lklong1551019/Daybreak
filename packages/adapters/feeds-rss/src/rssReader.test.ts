import { defaultSettings } from '@daybreak/domain'
import { expect, test, vi } from 'vitest'
import { RssReader } from './rssReader.ts'

const source = defaultSettings.sources.find(({ id }) => id === 'thanhnien')!
const window = { start: new Date('2026-12-28T17:00:00Z'), end: new Date('2026-12-29T17:00:00Z') }
const feed = `<rss><channel><item><title>Tin</title><link>https://www.thanhnien.vn/a.htm?utm_source=rss</link>
  <pubDate>Mon, 28 Dec 26 14:48:00 +0700</pubDate></item></channel></rss>`

test('labels each article with its paper and section', async () => {
  const reader = new RssReader(async () => new Response(feed))
  const { articles, problems } = await reader.read(source, window)
  expect(problems).toEqual([])
  expect(articles.map(({ topic }) => topic)).toEqual(['politics', 'world'])
  expect(articles[0]).toMatchObject({
    id: 'https://thanhnien.vn/a.htm',
    url: 'https://www.thanhnien.vn/a.htm?utm_source=rss',
    sourceId: 'thanhnien',
    sourceName: 'Thanh Niên',
  })
})

test('one failing section is reported and does not hide the others', async () => {
  const reader = new RssReader(async (url) =>
    String(url).includes('thoi-su') ? new Response('', { status: 503 }) : new Response(feed),
  )
  const { articles, problems } = await reader.read(source, window)
  expect(articles).toHaveLength(1)
  expect(problems).toEqual(['Thanh Niên / Thời sự: HTTP 503'])
})

test('warns when a feed does not reach back to the start of the day', async () => {
  const reader = new RssReader(async () => new Response(feed))
  const early = { ...window, start: new Date('2026-12-27T17:00:00Z') }
  const { articles, problems } = await reader.read(source, early)
  expect(articles).toHaveLength(2)
  expect(problems[0]).toBe('Thanh Niên / Thời sự: feed too short, early news may be missing')
})

test('tries again once', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>()
  fetch.mockRejectedValueOnce(new Error('reset')).mockImplementation(async () => new Response(feed))
  const one = { ...source, sections: source.sections.slice(0, 1) }
  expect((await new RssReader(fetch).read(one, window)).articles).toHaveLength(1)
  expect(fetch).toHaveBeenCalledTimes(2)
})

test('refuses an address that is not https, and an endless feed', async () => {
  const plain = { ...source, sections: [{ ...source.sections[0]!, url: 'http://a.example/rss' }] }
  const small = new RssReader(async () => new Response(feed))
  expect((await small.read(plain, window)).problems[0]).toContain('needs an https address')
  const huge = new RssReader(async () => new Response('x'.repeat(6 * 1024 * 1024)))
  expect((await huge.read(source, window)).problems[0]).toContain('feed too large')
})
