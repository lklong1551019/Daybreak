import { describe, expect, test } from 'vitest'
import { composeDigest, type DigestOptions } from './digest.ts'
import { makeEdition, tidySummary } from './edition.ts'
import { anArticle, aStory } from './testing/builders.ts'

const options: DigestOptions = {
  style: 'full',
  messageLimit: 2000,
  webUrl: 'https://paper.example.dev',
}

function edition(count: number, article: Parameters<typeof anArticle>[0] = {}) {
  const stories = Array.from({ length: count }, (_, i) =>
    aStory({
      article: anArticle({
        url: `https://example.com/${i + 1}`,
        title: `Tin ${i + 1}`,
        ...article,
      }),
    }),
  )
  return makeEdition('2026-12-28', '2026-12-27', new Date('2026-12-27T23:03:00Z'), stories)
}

describe('composeDigest', () => {
  test('five items, each with its link to the original, then the edition', () => {
    const [message, ...others] = composeDigest(edition(9), options)
    expect(others).toEqual([])
    expect(message).toBe(
      [
        'Tin hôm qua, 27/12',
        ...[1, 2, 3, 4, 5].map((i) => `${i}. Tin ${i}\nMột mô tả.\nhttps://example.com/${i}`),
        'Đọc đủ số báo:\nhttps://paper.example.dev',
      ].join('\n\n'),
    )
  })

  test('at most two items from one paper while others have something', () => {
    const papers = ['A', 'A', 'A', 'A', 'B', 'B', 'C']
    const stories = papers.map((sourceName, i) =>
      aStory({
        article: anArticle({ sourceName, title: `${sourceName}${i}`, url: `https://e.com/${i}` }),
      }),
    )
    const many = makeEdition('2026-12-28', '2026-12-27', new Date(0), stories)
    const titles = composeDigest(many, options)[0]!.match(/(?<=^\d\. ).+$/gm)
    expect(titles).toEqual(['A0', 'A1', 'B4', 'B5', 'C6'])
  })

  test('a long digest splits between items: every link stays whole', () => {
    const long = edition(5, { title: 'T'.repeat(140), description: 'mô tả '.repeat(60) })
    const messages = composeDigest(long, { ...options, messageLimit: 700 })
    expect(messages.length).toBeGreaterThan(1)
    for (const text of messages) expect(text.length).toBeLessThanOrEqual(700)
    const everything = messages.join('\n')
    for (const item of long.items) expect(everything).toContain(`\n${item.url}`)
  })

  test('an address longer than a message is left out, not cut', () => {
    const [message] = composeDigest(
      edition(1, { url: `https://example.com/${'x'.repeat(3000)}` }),
      options,
    )
    expect(message).toContain('1. Tin 1')
    expect(message).not.toContain('https://example.com/x')
  })

  test('titles leaves out summaries but keeps links', () => {
    const [message] = composeDigest(edition(1), { ...options, style: 'titles' })
    expect(message).not.toContain('Một mô tả.')
    expect(message).toContain('1. Tin 1\nhttps://example.com/1')
  })

  test('link carries no news at all', () => {
    const [message] = composeDigest(edition(3), { ...options, style: 'link' })
    expect(message).toBe(
      'Tin hôm qua, 27/12\nSố báo hôm nay đã sẵn sàng.\n\nĐọc đủ số báo:\nhttps://paper.example.dev',
    )
  })

  test('works before the web app exists', () => {
    const [message] = composeDigest(edition(1), { style: 'full', messageLimit: 2000 })
    expect(message).not.toContain('Đọc đủ số báo')
  })
})

test('makeEdition carries the other papers and the picture', () => {
  const other = anArticle({ sourceName: 'Thanh Niên', url: 'https://thanhnien.vn/x' })
  const story = aStory({
    article: anArticle({ imageUrl: 'https://example.com/i.jpg' }),
    alsoIn: [other],
  })
  const [item] = makeEdition('2026-12-28', '2026-12-27', new Date(0), [story]).items
  expect(item).toMatchObject({
    imageUrl: 'https://example.com/i.jpg',
    alsoIn: [{ sourceName: 'Thanh Niên', url: 'https://thanhnien.vn/x' }],
  })
})

test('a summary replaces the description, and its brief goes in the digest', () => {
  const story = aStory()
  const summaries = new Map([
    [story.article.id, { summary: 'Hai câu. Đầy đủ.', brief: 'Một câu.' }],
  ])
  const paper = makeEdition('2026-12-28', '2026-12-27', new Date(0), [story], summaries)
  expect(paper.items[0]!.summary).toBe('Hai câu. Đầy đủ.')
  expect(composeDigest(paper, options)[0]).toContain('1. Một tiêu đề\nMột câu.\nhttps://')
})

test('tidySummary cuts to size, and refuses links and empty text', () => {
  const tidy = tidySummary({ summary: 'dài '.repeat(200), brief: 'ngắn '.repeat(50) })!
  expect(tidy.summary.length).toBeLessThanOrEqual(400)
  expect(tidy.brief.length).toBeLessThanOrEqual(140)
  expect(tidySummary({ summary: 'Xem https://bad.example', brief: 'Một câu.' })).toBeUndefined()
  expect(tidySummary({ summary: 'Hai câu.', brief: ' ' })).toBeUndefined()
})
