import type { Suggestion, TasteLink } from '@daybreak/domain'
import { describe, expect, test } from 'vitest'
import { learnTaste } from './learnTaste.ts'
import { MeteredModel } from './meteredModel.ts'
import {
  FakeModel,
  fixedArticles,
  MemoryLog,
  MemorySuggestions,
  MemoryUsage,
} from './testing/fakes.ts'

const link: TasteLink = { url: 'https://example.com/compose', want: 'more' }
const clock = { now: () => new Date('2026-12-27T23:03:00Z') }

function learning(links: TasteLink[], known: Suggestion[] = [], reply: unknown = { links: [] }) {
  const model = new FakeModel(() => reply)
  const ports = {
    model: new MeteredModel(model, new MemoryUsage(), clock),
    articles: fixedArticles('Đọc trace để tìm chỗ vẽ lại thừa.'),
    inbox: { load: async () => links },
    suggestions: new MemorySuggestions(known),
    log: new MemoryLog(),
  }
  return { ports, requests: model.requests }
}

describe('learnTaste', () => {
  test('saves a guess for each new link', async () => {
    const reply = { links: [{ n: 1, title: 'Tracing Compose', phrases: ['Compose performance'] }] }
    const { ports, requests } = learning([link], [], reply)
    await learnTaste(ports)
    expect(ports.suggestions.saved).toEqual([
      { ...link, title: 'Tracing Compose', phrases: ['Compose performance'] },
    ])
    expect(requests[0]!.prompt).toContain('Đọc trace')
  })

  test('asks about a link once, even when nothing could be guessed', async () => {
    const { ports, requests } = learning([link])
    await learnTaste(ports)
    await learnTaste(ports)
    expect(requests).toHaveLength(1)
    expect(ports.suggestions.saved).toEqual([{ ...link, title: link.url, phrases: [] }])
  })

  test('drops guesses the reader has answered, once there is something to save', async () => {
    const answered = {
      url: 'https://example.com/old',
      want: 'more' as const,
      title: '',
      phrases: [],
    }
    const { ports } = learning([link], [answered])
    await learnTaste(ports)
    expect(ports.suggestions.saved.map(({ url }) => url)).toEqual([link.url])
  })

  test('leaves out phrases that are too long, empty, or hold a link', async () => {
    const phrases = ['', 'x'.repeat(41), 'see www.example.com', 'Kotlin']
    const { ports } = learning([link], [], { links: [{ n: 1, title: 'T', phrases }] })
    await learnTaste(ports)
    expect(ports.suggestions.saved[0]!.phrases).toEqual(['Kotlin'])
  })

  test('the public log says how many links, never which', async () => {
    const { ports } = learning([link])
    await learnTaste(ports)
    expect(ports.log.lines).toEqual(['learned from 1 link(s)'])
  })
})
