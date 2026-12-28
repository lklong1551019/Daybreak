import { readFileSync } from 'node:fs'
import { defaultSettings } from '@daybreak/domain'
import { describe, expect, test } from 'vitest'
import {
  decodeEdition,
  decodeInbox,
  decodeJobState,
  decodeReading,
  decodeSources,
  decodeSuggestions,
  decodeTaste,
  decodeUsage,
  encodeEdition,
  encodeInbox,
  encodeJobState,
  encodeReading,
  encodeSources,
  encodeSuggestions,
  encodeTaste,
  encodeUsage,
  UnreadableFileError,
} from './files.ts'

const fixture = readFileSync(new URL('../fixtures/edition.json', import.meta.url), 'utf8')

describe('edition file', () => {
  test('the shared fixture survives a round trip', () => {
    const edition = decodeEdition(fixture)
    expect(edition.createdAt).toEqual(new Date('2026-12-27T23:03:00Z'))
    expect(JSON.parse(encodeEdition(edition))).toEqual(JSON.parse(fixture))
  })

  test('refuses a newer version and a link that is not a web address', () => {
    const file = JSON.parse(fixture)
    expect(() => decodeEdition(JSON.stringify({ ...file, version: 2 }))).toThrow(
      UnreadableFileError,
    )
    file.items[0].url = 'javascript:alert(1)'
    expect(() => decodeEdition(JSON.stringify(file))).toThrow('items.0.url')
  })
})

test('settings and job state survive a round trip', () => {
  expect(decodeSources(encodeSources(defaultSettings.sources))).toEqual(defaultSettings.sources)
  expect(decodeTaste(encodeTaste(defaultSettings.taste))).toEqual(defaultSettings.taste)
  expect(decodeJobState(encodeJobState({ digestDay: '2026-12-28' }))).toEqual({
    digestDay: '2026-12-28',
  })
  expect(decodeJobState(encodeJobState({}))).toEqual({})
  const report = {
    startedAt: new Date(0),
    finishedAt: new Date(1),
    sources: [{ id: 'vnexpress', articles: 40, complete: true }],
  }
  expect(decodeJobState(encodeJobState({ report }))).toEqual({ report })
})

test('usage survives a round trip', () => {
  const usage = { inputTokens: 9, outputTokens: 1, estimatedCostUsd: 0.01 }
  const records = [{ day: '2026-12-28', step: 'rank', requests: 1, ...usage }]
  expect(decodeUsage(encodeUsage(records))).toEqual(records)
})

test('reading marks survive a round trip', () => {
  const marks = [{ day: '2026-12-28', id: 'https://example.com/a', read: true, later: false }]
  expect(decodeReading(encodeReading(marks))).toEqual(marks)
})

test('links and suggestions survive a round trip', () => {
  const links = [
    { url: 'https://example.com/a', want: 'more' as const },
    { url: 'https://example.com/b', want: 'less' as const, title: 'B' },
  ]
  expect(decodeInbox(encodeInbox(links))).toEqual(links)
  const suggestions = [{ ...links[0]!, title: 'A', phrases: ['Compose performance'] }]
  expect(decodeSuggestions(encodeSuggestions(suggestions))).toEqual(suggestions)
})

test('a taste file from before dislikes still reads', () => {
  const { dislikes: _, ...old } = JSON.parse(encodeTaste(defaultSettings.taste))
  expect(decodeTaste(JSON.stringify(old)).dislikes).toEqual([])
})

test('an error names the field but never quotes the value', () => {
  const bad = JSON.stringify({ version: 1, digestDay: 'private words' })
  expect(() => decodeJobState(bad)).toThrow(/^job-state is unreadable: digestDay \(custom\)$/)
  expect(() => decodeJobState('{')).toThrow('not JSON')
})

// The macOS app reads and writes the same files in Swift, against the same examples.
describe('shared fixtures', () => {
  const same = (name: string, rewrite: (text: string) => string) => {
    const text = readFileSync(new URL(`../fixtures/${name}.json`, import.meta.url), 'utf8')
    expect(JSON.parse(rewrite(text))).toEqual(JSON.parse(text))
  }

  test('every file is written back as it was read', () => {
    same('edition', (text) => encodeEdition(decodeEdition(text)))
    same('default-sources', (text) => encodeSources(decodeSources(text)))
    same('default-taste', (text) => encodeTaste(decodeTaste(text)))
    same('reading', (text) => encodeReading(decodeReading(text)))
    same('inbox', (text) => encodeInbox(decodeInbox(text)))
    same('suggestions', (text) => encodeSuggestions(decodeSuggestions(text)))
    same('usage', (text) => encodeUsage(decodeUsage(text)))
    same('job-state', (text) => encodeJobState(decodeJobState(text)))
  })

  test('the defaults are the ones the job uses', () => {
    same('default-sources', () => encodeSources(defaultSettings.sources))
    same('default-taste', () => encodeTaste(defaultSettings.taste))
  })
})
