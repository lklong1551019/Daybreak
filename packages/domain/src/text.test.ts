import { describe, expect, test } from 'vitest'
import { mentions, normalize, shorten } from './text.ts'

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
