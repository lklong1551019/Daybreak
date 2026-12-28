import { type DayUsage, dailyTokenLimit, shortDay } from '@daybreak/domain'
import { useState } from 'react'
import { formatTokens, formatUsd } from './format.ts'

/** Tokens per day, input under output. Pointing at a day, or tabbing to it, reads it out above. */
export function TokenChart({ days }: { days: readonly DayUsage[] }) {
  const [picked, setPicked] = useState<string>()
  const shown = days.find(({ day }) => day === picked) ?? days.at(-1)
  const highest = Math.max(dailyTokenLimit, ...days.map(tokens))
  const percent = (count: number) => `${(count / highest) * 100}%`
  const steps = [0, dailyTokenLimit / 2, dailyTokenLimit]
  return (
    <figure className="section">
      <div className="chart-head">
        <h2>Token mỗi ngày</h2>
        <div className="legend">
          <span>
            <i className="input" />
            Input
          </span>
          <span>
            <i className="output" />
            Output
          </span>
        </div>
      </div>
      {shown && <figcaption aria-live="polite">{describe(shown)}</figcaption>}
      <div className="chart">
        <div className="scale" aria-hidden="true">
          {steps.map((step) => (
            <span key={step} style={{ bottom: percent(step) }}>
              {formatTokens(step)}
            </span>
          ))}
        </div>
        <div className="plot">
          <hr style={{ bottom: percent(dailyTokenLimit / 2) }} />
          <hr className="limit" style={{ bottom: percent(dailyTokenLimit) }} />
          <span className="limit-label" style={{ bottom: percent(dailyTokenLimit) }}>
            Daily limit {formatTokens(dailyTokenLimit)}
          </span>
          {days.map((usage) => (
            <button
              key={usage.day}
              type="button"
              className="bar"
              aria-label={describe(usage)}
              aria-pressed={usage === shown}
              onPointerEnter={() => setPicked(usage.day)}
              onFocus={() => setPicked(usage.day)}
              onClick={() => setPicked(usage.day)}
            >
              <span className="output" style={{ height: percent(usage.outputTokens) }} />
              <span className="input" style={{ height: percent(usage.inputTokens) }} />
            </button>
          ))}
        </div>
        <div className="dates" aria-hidden="true">
          {days.map(({ day }) => (
            <span key={day}>{day.slice(-2)}</span>
          ))}
        </div>
      </div>
    </figure>
  )
}

const tokens = ({ inputTokens, outputTokens }: DayUsage) => inputTokens + outputTokens

const describe = (usage: DayUsage) =>
  `${shortDay(usage.day)}: input ${formatTokens(usage.inputTokens)}, ` +
  `output ${formatTokens(usage.outputTokens)}, tổng ${formatTokens(tokens(usage))}, ` +
  `estimated cost ${formatUsd(usage.estimatedCostUsd)}`
