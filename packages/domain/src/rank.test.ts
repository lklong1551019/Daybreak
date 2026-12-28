import { describe, expect, test } from 'vitest'
import { defaultSettings } from './defaults.ts'
import { rankByRules, selectBest } from './rank.ts'
import { anArticle, aStory } from './testing/builders.ts'

const { taste } = defaultSettings
const rank = (article: Parameters<typeof anArticle>[0], alsoIn = 0) =>
  rankByRules(
    [{ article: anArticle(article), alsoIn: Array.from({ length: alsoIn }, () => anArticle()) }],
    taste,
  )[0]!

describe('rankByRules', () => {
  test('a favourite topic beats a minor one', () => {
    expect(rank({ topic: 'android' }).score).toBeGreaterThan(rank({ topic: 'science' }).score)
  })
  test('a liked subject adds points and is given as the reason', () => {
    const liked = rank({ topic: 'politics', title: 'Quốc hội bàn dự án luật' })
    expect(liked.score).toBeGreaterThan(rank({ topic: 'politics' }).score)
    expect(liked.reason).toBe('Có nhắc tới Quốc hội, dự án luật')
  })
  test('a story in several papers counts for more', () => {
    const shared = rank({}, 1)
    expect(shared.score).toBeGreaterThan(rank({}).score)
    expect(shared.reason).toBe('Nhiều báo cùng đưa')
  })
  test('a disliked subject costs points, never below zero', () => {
    const article = anArticle({ topic: 'other', title: 'Pixel deals today' })
    const stories = [{ article, alsoIn: [] }]
    const [neutral] = rankByRules(stories, taste)
    const [disliked] = rankByRules(stories, { ...taste, dislikes: ['deals'] })
    expect(disliked!.score).toBeLessThan(neutral!.score)
    expect(disliked!.score).toBe(0)
  })
  test('the score stops at 10', () => {
    expect(rank({ topic: 'android', title: 'Android Kotlin AI' }, 2).score).toBe(10)
  })
})

describe('selectBest', () => {
  test('best first, newest first between equals', () => {
    const old = aStory({ article: anArticle({ id: 'old' }) })
    const recent = aStory({
      article: anArticle({ id: 'new', publishedAt: new Date('2026-12-27T10:00:00Z') }),
    })
    const top = aStory({ article: anArticle({ id: 'top' }), score: 9 })
    expect(selectBest([old, recent, top]).map((story) => story.article.id)).toEqual([
      'top',
      'new',
      'old',
    ])
  })
  test('one topic cannot fill the edition', () => {
    const android = Array.from({ length: 10 }, () => aStory({ topic: 'android', score: 9 }))
    const world = aStory({ topic: 'world', score: 1 })
    const picked = selectBest([...android, world], { total: 5, perTopic: 3 })
    expect(picked.map((story) => story.topic)).toEqual(['android', 'android', 'android', 'world'])
  })
  test('stops at the total', () => {
    const stories = [aStory({ topic: 'world' }), aStory({ topic: 'tech' })]
    expect(selectBest(stories, { total: 1, perTopic: 4 })).toHaveLength(1)
  })
})
