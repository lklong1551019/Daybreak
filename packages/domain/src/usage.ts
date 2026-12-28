import { addDays, type Day } from './day.ts'

/** Leaves most of the Pro plan to the reader. */
export const dailyTokenLimit = 100_000
export const usageDaysKept = 90

export interface TokenUsage {
  readonly inputTokens: number
  readonly outputTokens: number
  /** What the same call would cost through the API; not a bill. */
  readonly estimatedCostUsd: number
}

/** What one step of the job used in one day. */
export interface UsageRecord extends TokenUsage {
  readonly day: Day
  readonly step: string
  readonly requests: number
}

export function tokensUsed(records: readonly UsageRecord[], day: Day): number {
  return records
    .filter((record) => record.day === day)
    .reduce((total, { inputTokens, outputTokens }) => total + inputTokens + outputTokens, 0)
}

/** Adds one request to its day and step, and drops records too old to keep. */
export function addUsage(
  records: readonly UsageRecord[],
  day: Day,
  step: string,
  usage: TokenUsage,
): UsageRecord[] {
  const isSame = (record: UsageRecord) => record.day === day && record.step === step
  const before = records.find(isSame)
  const oldestKept = addDays(day, 1 - usageDaysKept)
  return [
    ...records.filter((record) => !isSame(record) && record.day >= oldestKept),
    {
      day,
      step,
      requests: (before?.requests ?? 0) + 1,
      inputTokens: (before?.inputTokens ?? 0) + usage.inputTokens,
      outputTokens: (before?.outputTokens ?? 0) + usage.outputTokens,
      estimatedCostUsd: (before?.estimatedCostUsd ?? 0) + usage.estimatedCostUsd,
    },
  ]
}

/** On the high side: Vietnamese takes about one token for two characters. */
export const estimateTokens = (text: string): number => Math.ceil(text.length / 2)

export interface DayUsage extends TokenUsage {
  readonly day: Day
}

/** One total per day for the last `count` days, oldest first. A quiet day is zero, not missing. */
export function dailyUsage(
  records: readonly UsageRecord[],
  lastDay: Day,
  count: number,
): DayUsage[] {
  return Array.from({ length: count }, (_, index) => {
    const day = addDays(lastDay, index + 1 - count)
    return { day, ...totalUsage(records.filter((record) => record.day === day)) }
  })
}

export const totalUsage = (usages: readonly TokenUsage[]): TokenUsage =>
  usages.reduce<TokenUsage>(
    (total, usage) => ({
      inputTokens: total.inputTokens + usage.inputTokens,
      outputTokens: total.outputTokens + usage.outputTokens,
      estimatedCostUsd: total.estimatedCostUsd + usage.estimatedCostUsd,
    }),
    { inputTokens: 0, outputTokens: 0, estimatedCostUsd: 0 },
  )
