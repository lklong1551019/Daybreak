import {
  dailyTokenLimit,
  dailyUsage,
  dayOf,
  shortDay,
  type TokenUsage,
  totalUsage,
} from '@daybreak/domain'
import { formatTime, formatTokens, formatUsd } from '../components/format.ts'
import { TokenChart } from '../components/TokenChart.tsx'
import { usePaper } from '../model/context.ts'

const daysShown = 14

const stepNames: Readonly<Record<string, string>> = {
  rank: 'Chấm điểm tiêu đề',
  summarize: 'Đọc và tóm tắt bài',
  learn: 'Học gu từ link',
}

export function UsageScreen() {
  const [{ usage, today, state }] = usePaper()
  const days = dailyUsage(usage, today, daysShown)
  const total = totalUsage(days)
  const steps = usage.filter(({ day }) => day === today)
  const stepTotal = totalUsage(steps)
  const { report, digestDay } = state
  return (
    <>
      <header className="title">
        <h1>Token và chi phí</h1>
        <p>
          Đang dùng gói Claude Pro. Estimated cost tính theo giá API để bạn dễ hình dung, không phải
          tiền bị trừ.
        </p>
      </header>
      <main className="section">
        <div className="figures">
          <Figure
            label="Token hôm nay"
            value={formatTokens(tokens(stepTotal))}
            note={`Daily limit: ${formatTokens(dailyTokenLimit)}`}
          />
          <Figure
            label={`Token ${daysShown} ngày qua`}
            value={formatTokens(tokens(total))}
            note={`Trung bình ${formatTokens(Math.round(tokens(total) / daysShown))} mỗi ngày`}
          />
          <Figure
            label={`Estimated cost ${daysShown} ngày qua`}
            value={formatUsd(total.estimatedCostUsd)}
            note="Ước tính, không phải hóa đơn"
          />
          {report && (
            <Figure
              label="Lần chạy gần nhất"
              value={formatTime(report.startedAt)}
              note={`${shortDay(dayOf(report.startedAt))}, ${
                digestDay === dayOf(report.startedAt) ? 'đã gửi Zalo' : 'chưa gửi được Zalo'
              }`}
            />
          )}
        </div>
        <TokenChart days={days} />
        <section className="section">
          <h2>Hôm nay dùng vào việc gì</h2>
          {steps.length === 0 ? (
            <p>Hôm nay chưa dùng token nào.</p>
          ) : (
            <UsageTable
              first="Bước"
              rows={steps.map((step) => ({
                name: stepNames[step.step] ?? step.step,
                requests: step.requests,
                usage: step,
              }))}
              total={{
                name: 'Tổng',
                requests: steps.reduce((sum, { requests }) => sum + requests, 0),
                usage: stepTotal,
              }}
            />
          )}
        </section>
        <details>
          <summary>Xem số liệu từng ngày</summary>
          <UsageTable
            first="Ngày"
            rows={days.toReversed().map((day) => ({ name: shortDay(day.day), usage: day }))}
          />
        </details>
      </main>
    </>
  )
}

const tokens = ({ inputTokens, outputTokens }: TokenUsage) => inputTokens + outputTokens

function Figure({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div>
      <p className="small soft">{label}</p>
      <strong>{value}</strong>
      <p className="small soft">{note}</p>
    </div>
  )
}

interface UsageRow {
  readonly name: string
  readonly requests?: number
  readonly usage: TokenUsage
}

interface UsageTableProps {
  readonly first: string
  readonly rows: readonly UsageRow[]
  readonly total?: UsageRow
}

function UsageTable({ first, rows, total }: UsageTableProps) {
  const hasRequests = rows.some(({ requests }) => requests !== undefined)
  const cells = ({ name, requests, usage }: UsageRow) => (
    <>
      <td>{name}</td>
      {hasRequests && <td>{requests}</td>}
      <td>{formatTokens(usage.inputTokens)}</td>
      <td>{formatTokens(usage.outputTokens)}</td>
      <td>{formatUsd(usage.estimatedCostUsd)}</td>
    </>
  )
  return (
    <div className="table-box">
      <table>
        <thead>
          <tr>
            <th>{first}</th>
            {hasRequests && <th>Requests</th>}
            <th>Input</th>
            <th>Output</th>
            <th>Estimated cost</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>{cells(row)}</tr>
          ))}
        </tbody>
        {total && (
          <tfoot>
            <tr>{cells(total)}</tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}
