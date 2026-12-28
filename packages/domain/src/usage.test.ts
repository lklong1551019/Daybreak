import { expect, test } from 'vitest'
import { addUsage, dailyUsage, estimateTokens, tokensUsed } from './usage.ts'

const usage = { inputTokens: 100, outputTokens: 20, estimatedCostUsd: 0.25 }

test('requests of one day and step add up', () => {
  const once = addUsage([], '2026-12-28', 'rank', usage)
  const records = addUsage(once, '2026-12-28', 'rank', usage)
  expect(records).toEqual([
    {
      day: '2026-12-28',
      step: 'rank',
      requests: 2,
      inputTokens: 200,
      outputTokens: 40,
      estimatedCostUsd: 0.5,
    },
  ])
})

test('counts one day across its steps', () => {
  let records = addUsage([], '2026-12-27', 'rank', usage)
  records = addUsage(records, '2026-12-28', 'rank', usage)
  records = addUsage(records, '2026-12-28', 'summarize', usage)
  expect(tokensUsed(records, '2026-12-28')).toBe(240)
})

test('keeps 90 days', () => {
  let records = addUsage([], '2026-09-29', 'rank', usage)
  records = addUsage(records, '2026-09-30', 'rank', usage)
  records = addUsage(records, '2026-12-28', 'rank', usage)
  expect(records.map(({ day }) => day)).toEqual(['2026-09-30', '2026-12-28'])
})

test('estimates tokens from the length', () => expect(estimateTokens('abc')).toBe(2))

test('gives every day a total, quiet days included', () => {
  let records = addUsage([], '2026-12-26', 'rank', usage)
  records = addUsage(records, '2026-12-28', 'rank', usage)
  records = addUsage(records, '2026-12-28', 'summarize', usage)
  const none = { inputTokens: 0, outputTokens: 0, estimatedCostUsd: 0 }
  expect(dailyUsage(records, '2026-12-28', 2)).toEqual([
    { day: '2026-12-27', ...none },
    { day: '2026-12-28', inputTokens: 200, outputTokens: 40, estimatedCostUsd: 0.5 },
  ])
})
