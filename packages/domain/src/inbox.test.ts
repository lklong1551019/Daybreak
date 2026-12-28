import { expect, test } from 'vitest'
import { defaultSettings } from './defaults.ts'
import { addLink, learn, openSuggestions, removeLink, waitingLinks } from './inbox.ts'

const more = { url: 'https://example.com/a', want: 'more' as const }
const less = { ...more, want: 'less' as const }
const guess = { ...more, title: 'A', phrases: ['Kotlin'] }

test('a link is listed once, with the latest wish', () => {
  expect(addLink(addLink([], more), less)).toEqual([less])
  expect(removeLink([more], more.url)).toEqual([])
})

test('a link waits until there is a guess about that wish', () => {
  expect(waitingLinks([more], [])).toEqual([more])
  expect(waitingLinks([more], [guess])).toEqual([])
  expect(waitingLinks([less], [guess])).toEqual([less])
  expect(openSuggestions([more], [guess])).toEqual([guess])
  expect(openSuggestions([], [guess])).toEqual([])
})

test('a phrase is in one list at a time', () => {
  const taste = { ...defaultSettings.taste, likes: ['Kotlin', 'AI'], dislikes: ['Rust'] }
  expect(learn(taste, 'less', ['kotlin', 'iPhone'])).toMatchObject({
    likes: ['AI'],
    dislikes: ['Rust', 'kotlin', 'iPhone'],
  })
  expect(learn(taste, 'more', ['Rust'])).toMatchObject({
    likes: ['Kotlin', 'AI', 'Rust'],
    dislikes: [],
  })
})
