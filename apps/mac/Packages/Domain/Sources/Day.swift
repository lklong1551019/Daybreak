import Foundation

/// A calendar day in Vietnam, written `2026-12-28` in files.
public struct Day: Hashable, Sendable {
    public let text: String

    public init?(_ text: String) {
        guard text.wholeMatch(of: /\d{4}-\d{2}-\d{2}/) != nil,
            let start = Self.parse(text),
            Day(containing: start).text == text
        else { return nil }
        self.text = text
    }

    public init(containing instant: Date) {
        let parts = Self.calendar.dateComponents([.year, .month, .day], from: instant)
        text = String(format: "%04d-%02d-%02d", parts.year!, parts.month!, parts.day!)
    }

    public var start: Date { Self.parse(text)! }

    /// `27/12`, as a Vietnamese reader writes it.
    public var short: String {
        let parts = text.split(separator: "-")
        return "\(parts[2])/\(parts[1])"
    }

    public func adding(_ days: Int) -> Day {
        Day(containing: start.addingTimeInterval(TimeInterval(days) * 24 * 60 * 60))
    }

    /// Vietnam is UTC+7 all year, with no daylight saving.
    public static let timeZone = TimeZone(secondsFromGMT: 7 * 60 * 60)!

    private static let calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = timeZone
        return calendar
    }()

    private static func parse(_ text: String) -> Date? {
        let parts = text.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3 else { return nil }
        return calendar.date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2]))
    }
}

extension Day: Comparable {
    public static func < (left: Day, right: Day) -> Bool { left.text < right.text }
}

extension Day: Codable {
    public init(from decoder: any Decoder) throws {
        let container = try decoder.singleValueContainer()
        guard let day = Day(try container.decode(String.self)) else {
            throw DecodingError.dataCorruptedError(in: container, debugDescription: "not a calendar day")
        }
        self = day
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.singleValueContainer()
        try container.encode(text)
    }
}
