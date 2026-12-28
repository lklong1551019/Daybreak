import Charts
import Domain
import SwiftUI

struct UsageScreen: View {
    private static let daysShown = 14
    @Environment(Paper.self) private var paper

    var body: some View {
        let usage = paper.contents.usage
        let days = usage.daily(last: Self.daysShown, endingOn: paper.today)
        let steps = usage.filter { $0.day == paper.today }
        Page(
            title: "Token và chi phí",
            detail: "Đang dùng gói Claude Pro. Estimated cost tính theo giá API để bạn dễ hình dung, "
                + "không phải tiền bị trừ."
        ) {
            figures(today: steps.total, total: usage.filter { $0.day >= days[0].day }.total)
            TokenChart(days: days)
            Block(title: "Hôm nay dùng vào việc gì") {
                if steps.isEmpty { Text("Hôm nay chưa dùng token nào.") } else { StepTable(steps: steps) }
            }
        }
    }

    private func figures(today: TokenUsage, total: TokenUsage) -> some View {
        Flow(spacing: 40) {
            Figure(
                label: "Token hôm nay",
                value: today.tokens.asTokens,
                note: "Daily limit: \(TokenUsage.dailyLimit.asTokens)"
            )
            Figure(
                label: "Token \(Self.daysShown) ngày qua",
                value: total.tokens.asTokens,
                note: "Trung bình \((total.tokens / Self.daysShown).asTokens) mỗi ngày"
            )
            Figure(
                label: "Estimated cost \(Self.daysShown) ngày qua",
                value: total.estimatedCostUsd.asUsd,
                note: "Ước tính, không phải hóa đơn"
            )
            if let report = paper.contents.state.report {
                let day = Day(containing: report.startedAt)
                let isSent = paper.contents.state.digestDay == day
                Figure(
                    label: "Lần chạy gần nhất",
                    value: report.startedAt.clock,
                    note: "\(day.short), \(isSent ? "đã gửi Zalo" : "chưa gửi được Zalo")"
                )
            }
        }
    }
}

private struct Figure: View {
    let label: String
    let value: String
    let note: String

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(label).font(Theme.small).foregroundStyle(.secondary)
            Text(value).font(Theme.figure)
            Text(note).font(Theme.small).foregroundStyle(.secondary)
        }
        .accessibilityElement(children: .combine)
    }
}

/// Tokens per day, input under output. Pointing at a day reads it out above.
private struct TokenChart: View {
    let days: [DayUsage]
    @State private var picked: String?

    var body: some View {
        let shown = days.first { $0.day.short == picked } ?? days.last
        Block(title: "Token mỗi ngày") {
            if let shown { Text(describe(shown)).foregroundStyle(.secondary).monospacedDigit() }
            Chart {
                ForEach(days) { day in
                    bar(day, "Input", day.usage.inputTokens)
                    bar(day, "Output", day.usage.outputTokens)
                }
                RuleMark(y: .value("Token", TokenUsage.dailyLimit))
                    .lineStyle(StrokeStyle(lineWidth: 1, dash: [4, 3]))
                    .foregroundStyle(Color.secondary)
                    .annotation(position: .top, alignment: .trailing) {
                        Text("Daily limit \(TokenUsage.dailyLimit.asTokens)")
                            .font(Theme.small)
                            .foregroundStyle(.secondary)
                    }
            }
            .chartForegroundStyleScale(["Input": Theme.input, "Output": Theme.output])
            .chartLegend(position: .top, alignment: .trailing)
            .chartXSelection(value: $picked)
            .chartXAxis {
                AxisMarks { AxisValueLabel() }
            }
            .chartYAxis {
                AxisMarks(position: .leading, values: [0, TokenUsage.dailyLimit / 2, TokenUsage.dailyLimit]) { mark in
                    AxisGridLine()
                    AxisValueLabel { Text((mark.as(Int.self) ?? 0).asTokens) }
                }
            }
            .frame(height: 220)
        }
    }

    private func bar(_ day: DayUsage, _ kind: String, _ count: Int) -> some ChartContent {
        BarMark(x: .value("Ngày", day.day.short), y: .value("Token", count), width: .ratio(0.55))
            .foregroundStyle(by: .value("Loại", kind))
            .opacity(picked == nil || picked == day.day.short ? 1 : 0.5)
            .accessibilityLabel("\(day.day.short), \(kind)")
            .accessibilityValue(count.asTokens)
    }

    private func describe(_ day: DayUsage) -> String {
        let usage = day.usage
        return "\(day.day.short): input \(usage.inputTokens.asTokens), output \(usage.outputTokens.asTokens), "
            + "tổng \(usage.tokens.asTokens), estimated cost \(usage.estimatedCostUsd.asUsd)"
    }
}

private struct StepTable: View {
    private static let names = [
        "rank": "Chấm điểm tiêu đề", "summarize": "Đọc và tóm tắt bài", "learn": "Học gu từ link",
    ]
    let steps: [UsageRecord]

    var body: some View {
        Grid(alignment: .trailing, horizontalSpacing: 32, verticalSpacing: 8) {
            GridRow {
                Text("Bước").gridColumnAlignment(.leading)
                Text("Requests")
                Text("Input")
                Text("Output")
                Text("Estimated cost")
            }
            .font(Theme.label)
            Divider()
            ForEach(steps, id: \.step) { step in
                GridRow {
                    Text(Self.names[step.step] ?? step.step)
                    Text(String(step.requests))
                    Text(step.inputTokens.asTokens)
                    Text(step.outputTokens.asTokens)
                    Text(step.estimatedCostUsd.asUsd)
                }
            }
            Divider()
            GridRow {
                Text("Tổng")
                Text(String(steps.reduce(0) { $0 + $1.requests }))
                Text(steps.total.inputTokens.asTokens)
                Text(steps.total.outputTokens.asTokens)
                Text(steps.total.estimatedCostUsd.asUsd)
            }
            .fontWeight(.semibold)
        }
        .monospacedDigit()
        .fixedSize()
    }
}
