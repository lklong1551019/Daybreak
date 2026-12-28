import { expect, test } from 'vitest'
import { addDays } from './day.ts'
import { expiredDays, maxDaysPurged, TooManyExpiredError } from './retention.ts'

const today = '2026-12-28'

test('keeps exactly seven days, today included', () => {
  const stored = Array.from({ length: 9 }, (_, i) => addDays(today, -i))
  expect(expiredDays(stored, today)).toEqual(['2026-12-20', '2026-12-21'])
})

test('a day from the future is not old', () =>
  expect(expiredDays(['2027-01-05'], today)).toEqual([]))

test('refuses to delete an abnormal number of days', () => {
  const stored = Array.from({ length: maxDaysPurged + 1 }, (_, i) => addDays(today, -30 - i))
  expect(() => expiredDays(stored, today)).toThrow(TooManyExpiredError)
})
