/// What the reader did with one item of one edition.
public struct ReadingMark: Codable, Hashable, Sendable {
    public let day: Day
    public let id: String
    public var read: Bool
    public var later: Bool

    public init(day: Day, id: String, read: Bool = false, later: Bool = false) {
        self.day = day
        self.id = id
        self.read = read
        self.later = later
    }
}

public struct ReadingChange: Codable, Hashable, Sendable {
    let day: Day
    let id: String
    let read: Bool?
    let later: Bool?
    /// The day the change was made: marks too old by then are dropped.
    let madeOn: Day

    public init(day: Day, id: String, read: Bool? = nil, later: Bool? = nil, madeOn: Day) {
        self.day = day
        self.id = id
        self.read = read
        self.later = later
        self.madeOn = madeOn
    }

    func apply(to marks: [ReadingMark]) -> [ReadingMark] {
        var mark = marks.mark(day: day, id: id) ?? ReadingMark(day: day, id: id)
        mark.read = read ?? mark.read
        mark.later = later ?? mark.later
        let oldestKept = Edition.oldestKept(on: madeOn)
        return (marks.filter { $0.day != day || $0.id != id } + [mark])
            .filter { $0.day >= oldestKept && ($0.read || $0.later) }
    }
}

extension [ReadingMark] {
    public func mark(day: Day, id: String) -> ReadingMark? {
        first { $0.day == day && $0.id == id }
    }
}

public struct SavedItem: Hashable, Sendable {
    public let day: Day
    public let item: Edition.Item
}

extension [Edition] {
    /// The items put aside for later, newest edition first.
    public func saved(_ marks: [ReadingMark]) -> [SavedItem] {
        sorted { $0.day > $1.day }.flatMap { edition in
            edition.items
                .filter { marks.mark(day: edition.day, id: $0.id)?.later ?? false }
                .map { SavedItem(day: edition.day, item: $0) }
        }
    }
}
