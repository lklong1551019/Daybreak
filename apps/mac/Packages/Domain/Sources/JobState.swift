import Foundation

/// How the last morning run went.
public struct JobState: Codable, Hashable, Sendable {
    /// The day the last digest went out.
    public let digestDay: Day?
    public let report: RunReport?

    public init(digestDay: Day? = nil, report: RunReport? = nil) {
        self.digestDay = digestDay
        self.report = report
    }
}

public struct RunReport: Codable, Hashable, Sendable {
    public struct Source: Codable, Hashable, Sendable {
        public let id: String
        public let articles: Int
        /// False when a section failed, or may have left out part of the day.
        public let complete: Bool

        public init(id: String, articles: Int, complete: Bool) {
            self.id = id
            self.articles = articles
            self.complete = complete
        }
    }

    public let startedAt: Date
    public let finishedAt: Date
    public let sources: [Source]

    public init(startedAt: Date, finishedAt: Date, sources: [Source]) {
        self.startedAt = startedAt
        self.finishedAt = finishedAt
        self.sources = sources
    }
}
