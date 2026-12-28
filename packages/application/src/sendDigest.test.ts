import type { Edition } from '@daybreak/domain'
import { describe, expect, test } from 'vitest'
import { MessageRefusedError } from './ports.ts'
import { sendDigest } from './sendDigest.ts'
import { FakeMessenger } from './testing/fakes.ts'

const item = (n: number): Edition['items'][number] => ({
  id: `${n}`,
  title: `Tin ${n}`,
  summary: `Mô tả ${n}`,
  url: `https://example.com/${n}`,
  sourceName: 'VnExpress',
  topic: 'world',
  reason: '',
  publishedAt: new Date(0),
  alsoIn: [],
})
const edition: Edition = {
  day: '2026-12-28',
  newsDay: '2026-12-27',
  createdAt: new Date(0),
  items: [item(1), item(2), item(3)],
}

describe('sendDigest', () => {
  test('sends the full digest when nothing objects', async () => {
    const messenger = new FakeMessenger()
    expect(await sendDigest(messenger, edition)).toBe('full')
    expect(messenger.sent[0]).toContain('Mô tả 1')
  })

  test('drops the summaries, then the news, when the wording is refused', async () => {
    const summaries = new FakeMessenger((text) => text.includes('Mô tả'))
    expect(await sendDigest(summaries, edition)).toBe('titles')
    const titles = new FakeMessenger((text) => text.includes('Tin 1'))
    expect(await sendDigest(titles, edition)).toBe('link')
    expect(titles.sent).toHaveLength(1)
  })

  test('does not repeat items when only a later part is refused', async () => {
    const messenger = new FakeMessenger((text) => text.includes('Mô tả 3'), 100)
    expect(await sendDigest(messenger, edition)).toBe('link')
    const everything = messenger.sent.join('\n')
    expect(everything.match(/Tin 1/g)).toHaveLength(1)
  })

  test('gives up when even the bare link is refused', async () => {
    const messenger = new FakeMessenger(() => true)
    await expect(sendDigest(messenger, edition)).rejects.toThrow(MessageRefusedError)
  })
})
