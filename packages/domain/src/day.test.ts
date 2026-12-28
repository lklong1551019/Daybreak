import { describe, expect, test } from 'vitest'
import { addDays, dayOf, isDay, shortDay, startOfDay } from './day.ts'

describe('days in Vietnam', () => {
  test('a day turns at 17:00 UTC, not at midnight UTC', () => {
    expect(dayOf(new Date('2026-12-27T16:59:59Z'))).toBe('2026-12-27')
    expect(dayOf(new Date('2026-12-27T17:00:00Z'))).toBe('2026-12-28')
  })

  test('the 6 am job, 23:03 UTC the evening before, belongs to the new day', () => {
    expect(dayOf(new Date('2026-12-27T23:03:00Z'))).toBe('2026-12-28')
  })

  test('startOfDay and dayOf are inverses', () => {
    expect(startOfDay('2026-12-28').toISOString()).toBe('2026-12-27T17:00:00.000Z')
    expect(dayOf(startOfDay('2026-12-28'))).toBe('2026-12-28')
  })

  test('adding days crosses months, years, and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })

  test.each([
    ['2026-12-28', true],
    ['2026-02-30', false],
    ['2026-13-01', false],
    ['28/12/2026', false],
    ['', false],
  ])('isDay(%j) is %j', (text, expected) => expect(isDay(text)).toBe(expected))

  test('shortDay reads the Vietnamese way', () => expect(shortDay('2026-12-07')).toBe('07/12'))
})
