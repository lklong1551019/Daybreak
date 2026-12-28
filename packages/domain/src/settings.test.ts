import { describe, expect, it } from 'vitest'
import { defaultSettings } from './defaults.ts'
import {
  activeSources,
  addFeed,
  addWord,
  feedAddress,
  isAdded,
  removeSource,
  removeWord,
  setSectionEnabled,
  setSourceEnabled,
} from './settings.ts'

const { sources } = defaultSettings
const activeIds = (list = sources) => activeSources(list).map(({ id }) => id)

describe('sources', () => {
  it('switches a source or one of its sections', () => {
    expect(activeIds(setSourceEnabled(sources, 'vnexpress', false))).not.toContain('vnexpress')
    const changed = activeSources(setSectionEnabled(sources, 'vnexpress', 'kinh-doanh', true))
    expect(changed[0]!.sections.map(({ id }) => id)).toContain('kinh-doanh')
    expect(changed.slice(1)).toEqual(activeSources(sources).slice(1))
  })

  it('takes only secure web addresses as feeds', () => {
    expect(feedAddress(' https://example.com/rss ')).toBe('https://example.com/rss')
    for (const text of ['http://example.com/rss', 'example.com', 'https://localhost', 'file:///a'])
      expect(feedAddress(text)).toBeUndefined()
  })

  it('adds a feed once, and removes it', () => {
    const address = 'https://www.example.com/rss'
    const added = addFeed(sources, address, 'tech')
    expect(added.at(-1)).toMatchObject({ id: address, name: 'example.com', enabled: true })
    expect(addFeed(setSourceEnabled(added, address, false), address, 'tech')).toEqual(added)
    expect(added.filter(isAdded).map(({ id }) => id)).toEqual([address])
    expect(removeSource(added, address)).toEqual(sources)
  })

  it('switches on a built-in section instead of adding it again', () => {
    const address = 'https://vnexpress.net/rss/kinh-doanh.rss'
    const changed = addFeed(sources, address, 'other')
    expect(changed).toEqual(setSectionEnabled(sources, 'vnexpress', 'kinh-doanh', true))
  })
})

describe('words', () => {
  it('adds a word once, whatever its case and spaces', () => {
    expect(addWord(['Kotlin'], '  Jetpack   Compose ')).toEqual(['Kotlin', 'Jetpack Compose'])
    expect(addWord(['Kotlin'], 'kotlin')).toEqual(['Kotlin'])
    expect(addWord([], '  ')).toEqual([])
    expect(removeWord(['a', 'b'], 'a')).toEqual(['b'])
  })
})
