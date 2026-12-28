import { expect, test } from 'vitest'
import { makeRelease, notesOf } from './changelog.ts'

test('keeps what a reader notices, oldest first', () => {
  const release = makeRelease(27010101, '2027-01-04', [
    'chore: update packages',
    'ui: larger headlines',
    'fix(feeds): read two-digit years',
    'feat: show pictures',
    'feat: read editions',
    '',
  ])
  expect(release).toEqual({
    version: '27.01.01',
    code: 27010101,
    date: '2027-01-04',
    new: ['Read editions', 'Show pictures'],
    fixed: ['Read two-digit years'],
    improved: ['Larger headlines'],
  })
  expect(notesOf(release)).toContain('new:\n- Read editions\n- Show pictures')
})

test('a release without visible changes says so', () => {
  expect(notesOf(makeRelease(27010101, '2027-01-04', ['ci: faster']))).toContain('Maintenance')
})
