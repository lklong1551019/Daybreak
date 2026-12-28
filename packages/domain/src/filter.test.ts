import { expect, test } from 'vitest'
import { defaultSettings } from './defaults.ts'
import { publishedOn, withoutHidden } from './filter.ts'
import { activeSources } from './settings.ts'
import { anArticle } from './testing/builders.ts'

const taste = defaultSettings.taste

test('publishedOn uses the Vietnamese day', () => {
  const late = anArticle({ publishedAt: new Date('2026-12-27T16:30:00Z') })
  const nextDay = anArticle({ publishedAt: new Date('2026-12-27T17:30:00Z') })
  expect(publishedOn([late, nextDay], '2026-12-27')).toEqual([late])
})

test('withoutHidden drops hidden keywords and topics', () => {
  const kept = anArticle({ title: 'Quốc hội họp' })
  const accident = anArticle({ title: 'Tai nạn trên cao tốc' })
  const inDescription = anArticle({ description: 'Chuyện showbiz' })
  const all = [kept, accident, inDescription]
  expect(withoutHidden(all, taste)).toEqual([kept])
  expect(withoutHidden(all, { ...taste, topics: { ...taste.topics, world: 0 } })).toEqual([])
})

test('activeSources leaves out what is switched off', () => {
  const [first, second, ...rest] = defaultSettings.sources
  const off = [
    { ...first!, sections: first!.sections.map((section) => ({ ...section, enabled: false })) },
    { ...second!, enabled: false },
    ...rest,
  ]
  const ids = activeSources(off).map((source) => source.id)
  expect(ids).not.toContain('vnexpress')
  expect(ids).not.toContain('thanhnien')
  const sections = activeSources(defaultSettings.sources)[0]!.sections.map((section) => section.id)
  expect(sections).not.toContain('kinh-doanh')
})
