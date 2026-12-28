public struct TokenUsage: Hashable, Sendable {
    public var inputTokens = 0
    public var outputTokens = 0
    /// What the same calls would cost through the API; not a bill.
    public var estimatedCostUsd = 0.0

    public var tokens: Int { inputTokens + outputTokens }

    /// The job stops asking Claude past this.
    public static let dailyLimit = 100_000
}

/// What one step of the job used in one day.
public struct UsageRecord: Codable, Hashable, Sendable {
    public let day: Day
    public let step: String
    public let requests: Int
    public let inputTokens: Int
    public let outputTokens: Int
    public let estimatedCostUsd: Double

    public init(
        day: Day,
        step: String,
        requests: Int,
        inputTokens: Int,
        outputTokens: Int,
        estimatedCostUsd: Double
    ) {
        self.day = day
        self.step = step
        self.requests = requests
        self.inputTokens = inputTokens
        self.outputTokens = outputTokens
        self.estimatedCostUsd = estimatedCostUsd
    }
}

public struct DayUsage: Hashable, Identifiable, Sendable {
    public let day: Day
    public let usage: TokenUsage
    public var id: Day { day }
}

extension [UsageRecord] {
    public var total: TokenUsage {
        reduce(into: TokenUsage()) { total, record in
            total.inputTokens += record.inputTokens
            total.outputTokens += record.outputTokens
            total.estimatedCostUsd += record.estimatedCostUsd
        }
    }

    /// One total per day for the last `count` days, oldest first. A quiet day is zero, not missing.
    public func daily(last count: Int, endingOn lastDay: Day) -> [DayUsage] {
        (0..<count).map { index in
            let day = lastDay.adding(index + 1 - count)
            return DayUsage(day: day, usage: filter { $0.day == day }.total)
        }
    }
}
