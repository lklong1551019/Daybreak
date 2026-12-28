/// The files the apps write. Web and Mac both change them, so a change is applied to what is in
/// Drive now, never to a copy held here.
public struct ReaderData: Codable, Hashable, Sendable {
    public var sources = Source.defaults
    public var taste = Taste.defaults
    public var reading: [ReadingMark] = []
    public var inbox: [TasteLink] = []

    public init() {}
}

/// One thing the reader did. Kept on this Mac until it is saved, and it may be applied more than
/// once, so it says what should be true, never "toggle".
public enum ReaderChange: Codable, Hashable, Sendable {
    case sources(SourcesChange)
    case taste(TasteChange)
    case reading(ReadingChange)
    case inbox(InboxChange)
}

extension ReaderData {
    public mutating func apply(_ change: ReaderChange) {
        switch change {
        case .sources(let change): sources = change.apply(to: sources)
        case .taste(let change): taste = change.apply(to: taste)
        case .reading(let change): reading = change.apply(to: reading)
        case .inbox(let change): inbox = change.apply(to: inbox)
        }
    }

    public func applying(_ changes: [ReaderChange]) -> ReaderData {
        changes.reduce(into: self) { $0.apply($1) }
    }
}

/// Everything there is to show, as of one moment.
public struct Contents: Codable, Hashable, Sendable {
    /// Newest first.
    public var editions: [Edition] = []
    /// Days whose file this build cannot read.
    public var unreadable: [Day] = []
    public var state = JobState()
    public var usage: [UsageRecord] = []
    /// What the morning run made of the links in the inbox.
    public var suggestions: [Suggestion] = []
    public var reader = ReaderData()

    public init() {}
}

/// Where the paper is kept.
public protocol Library: Sendable {
    func load() async throws(LibraryError) -> Contents
    /// Applies the changes to the stored files, and returns `known` with those files as they are now.
    func save(_ changes: [ReaderChange], over known: ReaderData) async throws(LibraryError) -> ReaderData
}

public enum LibraryError: Error, Hashable, Sendable {
    case signedOut, offline
    /// A file is not what this build expects: a newer build wrote it.
    case unreadable
    case failed
}

/// The reader's Google account.
public protocol Account: Sendable {
    func isSignedIn() async -> Bool
    func signIn() async throws(SignInError)
    func signOut() async
}

public enum SignInError: Error, Hashable, Sendable {
    /// This build has no Google client.
    case notConfigured
    case cancelled, offline, failed
}

/// The last contents seen and the changes not saved yet, for reading and working offline.
public struct Snapshot: Codable, Hashable, Sendable {
    public var contents: Contents
    public var waiting: [ReaderChange]

    public init(contents: Contents = Contents(), waiting: [ReaderChange] = []) {
        self.contents = contents
        self.waiting = waiting
    }
}

public protocol SnapshotStore: Sendable {
    func load() async -> Snapshot?
    func save(_ snapshot: Snapshot) async
    func clear() async
}
