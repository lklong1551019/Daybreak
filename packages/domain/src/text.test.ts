import { describe, expect, test } from 'vitest'
import { addWord, mentions, normalize, removeWord, shorten, withoutLabels } from './text.ts'

test('normalize makes composed and decomposed Vietnamese equal', () => {
  expect(normalize('Quốc  Hội'.normalize('NFD'))).toBe('quốc hội')
})

describe('mentions', () => {
  test('finds whole words, whatever the case and punctuation', () => {
    expect(mentions('Cuộc đua AI: ai thắng?', 'ai')).toBe(true)
    expect(mentions('Họp Quốc hội, sáng nay', 'quốc hội')).toBe(true)
  })
  test('does not find a word inside another', () => {
    expect(mentions('Vụ tai nạn sáng nay', 'AI')).toBe(false)
  })
  test('an empty phrase matches nothing', () => expect(mentions('gì đó', ' ')).toBe(false))
})

describe('withoutLabels', () => {
  test.each([
    ['You should change these settings [Video]', 'You should change these settings'],
    ['Contacts tab is back [Gallery] [U]', 'Contacts tab is back'],
    ['December updates [U: Transitive Pairing]', 'December updates'],
    ['Gemini makes odd sounds (Updated)', 'Gemini makes odd sounds'],
  ])('%s', (title, expected) => expect(withoutLabels(title)).toBe(expected))

  test.each([
    'X has media issues (Update: Working again)',
    'Pixel 11 (2026) review',
    'Why [redacted] matters',
    '[Video]',
  ])('keeps %s', (title) => expect(withoutLabels(title)).toBe(title))
})

test('withoutLabels stays fast on a title made of labels', () => {
  const start = performance.now()
  withoutLabels(`${' [a]'.repeat(20_000)}x`)
  expect(performance.now() - start).toBeLessThan(200)
})

describe('shorten', () => {
  test('leaves a short text alone', () => expect(shorten(' một  hai ', 20)).toBe('một hai'))
  test('cuts at a word and stays within the limit', () => {
    const cut = shorten('một hai ba bốn năm', 13)
    expect(cut).toBe('một hai...')
    expect(cut.length).toBeLessThanOrEqual(13)
  })
  test('cuts one very long word anywhere', () =>
    expect(shorten('a'.repeat(50), 10)).toBe('aaaaaaa...'))
  test('never leaves half an emoji', () => {
    expect(shorten('aaaaaa\u{1F600}bbbbbbbb', 10)).toBe('aaaaaa...')
  })
})

describe('words', () => {
  test('adds a word once, whatever its case and spaces', () => {
    expect(addWord(['Kotlin'], '  Jetpack   Compose ')).toEqual(['Kotlin', 'Jetpack Compose'])
    expect(addWord(['Kotlin'], 'kotlin')).toEqual(['Kotlin'])
    expect(addWord([], '  ')).toEqual([])
    expect(removeWord(['a', 'b'], 'a')).toEqual(['b'])
  })
})
