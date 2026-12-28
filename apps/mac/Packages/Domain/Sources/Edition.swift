import Foundation

public enum Topic: String, Codable, CodingKeyRepresentable, CaseIterable, Sendable {
    case android, tech, politics, world, science, other
}

/// One morning's paper: finished and in order, so the app only has to show it.
public struct Edition: Codable, Hashable, Sendable {
    /// The morning it comes out.
    public let day: Day
    /// The day its news is from: the day before.
    public let newsDay: Day
    public let createdAt: Date
    public let items: [Item]

    public init(day: Day, newsDay: Day, createdAt: Date, items: [Item]) {
        self.day = day
        self.newsDay = newsDay
        self.createdAt = createdAt
        self.items = items
    }

    public struct Item: Codable, Hashable, Identifiable, Sendable {
        public let id: String
        public let title: String
        public let summary: String
        public let url: WebAddress
        public let sourceName: String
        public let topic: Topic
        /// Why it was picked.
        public let reason: String
        public let publishedAt: Date
        public let imageUrl: WebAddress?
        /// Other papers that ran the same story.
        public let alsoIn: [Copy]

        public init(
            id: String,
            title: String,
            summary: String,
            url: WebAddress,
            sourceName: String,
            topic: Topic,
            reason: String,
            publishedAt: Date,
            imageUrl: WebAddress? = nil,
            alsoIn: [Copy] = []
        ) {
            self.id = id
            self.title = title
            self.summary = summary
            self.url = url
            self.sourceName = sourceName
            self.topic = topic
            self.reason = reason
            self.publishedAt = publishedAt
            self.imageUrl = imageUrl
            self.alsoIn = alsoIn
        }
    }

    public struct Copy: Codable, Hashable, Sendable {
        public let sourceName: String
        public let url: WebAddress

        public init(sourceName: String, url: WebAddress) {
            self.sourceName = sourceName
            self.url = url
        }
    }
}

extension Edition {
    public static let daysKept = 7
    private static let wordsPerMinute = 200.0

    public static func oldestKept(on today: Day) -> Day { today.adding(1 - daysKept) }

    public struct TopicGroup: Hashable, Sendable {
        public let topic: Topic
        public let items: [Item]
    }

    /// The best story on its own, the rest under their topics, best topic first.
    public var layout: (lead: Item?, groups: [TopicGroup]) {
        let rest = items.dropFirst()
        let order = rest.map(\.topic).reduce(into: [Topic]()) { if !$0.contains($1) { $0.append($1) } }
        let groups = order.map { topic in TopicGroup(topic: topic, items: rest.filter { $0.topic == topic }) }
        return (items.first, groups)
    }

    public var readingMinutes: Int {
        let count = items.reduce(0) { $0 + $1.title.words.count + $1.summary.words.count }
        return max(1, Int((Double(count) / Self.wordsPerMinute).rounded()))
    }
}
