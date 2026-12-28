import { expect, test } from 'vitest'
import { dayRoute, parseRoute, routes } from './routes.ts'

test('reads every address back, and falls back to today', () => {
  for (const [screen, address] of Object.entries(routes))
    expect(parseRoute(address)).toEqual({ screen })
  expect(parseRoute(dayRoute('2026-12-28'))).toEqual({ screen: 'day', day: '2026-12-28' })
  expect(parseRoute('#/so-bao/soon')).toEqual({ screen: 'today' })
  expect(parseRoute('')).toEqual({ screen: 'today' })
})
