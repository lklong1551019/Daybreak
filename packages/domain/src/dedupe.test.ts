import { describe, expect, test } from 'vitest'
import { canonicalUrl, groupStories, uniqueArticles } from './dedupe.ts'
import { anArticle } from './testing/builders.ts'

describe('canonicalUrl', () => {
  test('ignores tracking, fragment, www, http, and a trailing slash', () => {
    expect(canonicalUrl('http://www.example.com/a/?utm_source=x&fbclid=1#top')).toBe(
      'https://example.com/a',
    )
  })
  test('keeps parameters that choose the article, in a fixed order', () => {
    expect(canonicalUrl('https://example.com/item?id=2&a=1')).toBe(
      'https://example.com/item?a=1&id=2',
    )
  })
})

test('uniqueArticles keeps the first copy', () => {
  const first = anArticle({ id: 'x', topic: 'politics' })
  const second = anArticle({ id: 'x', topic: 'world' })
  expect(uniqueArticles([first, second, anArticle({ id: 'y' })])).toHaveLength(2)
  expect(uniqueArticles([first, second])[0]).toBe(first)
})

describe('groupStories', () => {
  const vnexpress = anArticle({ id: '1', title: 'Quốc hội thông qua luật Dữ liệu sửa đổi' })
  const thanhnien = anArticle({
    id: '2',
    sourceId: 'thanhnien',
    title: 'Quốc hội thông qua luật Dữ liệu',
  })

  test('puts the same story from two papers together', () => {
    expect(groupStories([vnexpress, thanhnien])).toEqual([
      { article: vnexpress, alsoIn: [thanhnien] },
    ])
  })
  test('keeps different stories apart', () => {
    const other = anArticle({ id: '3', sourceId: 'thanhnien', title: 'Giá vàng tăng mạnh' })
    expect(groupStories([vnexpress, other])).toHaveLength(2)
  })
  test('never groups two articles of one paper', () => {
    expect(groupStories([vnexpress, { ...vnexpress, id: '4' }])).toHaveLength(2)
    expect(groupStories([vnexpress, thanhnien, { ...thanhnien, id: '5' }])).toHaveLength(2)
  })
  test('titles without words are not alike', () => {
    const empty = anArticle({ id: '6', title: '...' })
    expect(groupStories([empty, { ...empty, id: '7', sourceId: 'other' }])).toHaveLength(2)
  })
})
