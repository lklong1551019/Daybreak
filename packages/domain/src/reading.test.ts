import { describe, expect, it } from 'vitest'
import type { Edition } from './edition.ts'
import { markItem, markOf, savedItems } from './reading.ts'

const today = '2026-12-28'
const item = { day: today, id: 'a' }

describe('markItem', () => {
  it('changes only what it is told to', () => {
    const later = markItem([], { ...item, later: true }, today)
    const read = markItem(later, { ...item, read: true }, today)
    expect(read).toEqual([{ ...item, read: true, later: true }])
  })

  it('gives the same marks when applied twice', () => {
    const once = markItem([], { ...item, read: true }, today)
    expect(markItem(once, { ...item, read: true }, today)).toEqual(once)
  })

  it('forgets an item that is neither read nor saved', () => {
    const saved = markItem([], { ...item, later: true }, today)
    expect(markItem(saved, { ...item, later: false }, today)).toEqual([])
  })

  it('drops marks with their news after seven days', () => {
    const marks = ['2026-12-21', '2026-12-22'].map((day) => ({
      day,
      id: 'a',
      read: true,
      later: false,
    }))
    const days = markItem(marks, { ...item, read: true }, today).map(({ day }) => day)
    expect(days).toEqual(['2026-12-22', today])
  })
})

describe('savedItems', () => {
  const edition = (day: string): Edition => ({
    day,
    newsDay: day,
    createdAt: new Date(0),
    items: ['a', 'b'].map((id) => ({
      id,
      title: id,
      summary: '',
      url: 'https://example.com',
      sourceName: 'Paper',
      topic: 'tech',
      reason: '',
      publishedAt: new Date(0),
      alsoIn: [],
    })),
  })

  it('lists saved items, newest edition first', () => {
    const marks = [
      { day: '2026-12-27', id: 'b', read: true, later: true },
      { day: today, id: 'a', read: false, later: true },
      { day: today, id: 'b', read: true, later: false },
    ]
    const saved = savedItems([edition('2026-12-27'), edition(today)], marks)
    expect(saved.map(({ day, item: { id } }) => [day, id])).toEqual([
      [today, 'a'],
      ['2026-12-27', 'b'],
    ])
    expect(markOf(marks, today, 'c')).toBeUndefined()
  })
})
