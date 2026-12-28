import Foundation

/// One published build and its notes, from `releases.json`.
public struct Release: Sendable, Hashable, Decodable, Identifiable {
    public let version: String
    /// YYMMNNBB. Builds compare by this, since one version can ship twice.
    public let code: Int
    public let date: String
    public let new: [String]
    public let fixed: [String]
    public let improved: [String]

    public var id: Int { code }

    public init(
        version: String,
        code: Int,
        date: String = "",
        new: [String] = [],
        fixed: [String] = [],
        improved: [String] = []
    ) {
        self.version = version
        self.code = code
        self.date = date
        self.new = new
        self.fixed = fixed
        self.improved = improved
    }
}

/// Where the app learns about new builds.
public protocol ReleaseFeed: Sendable {
    func releases() async throws -> [Release]
}

extension Release {
    /// The real file is a few kilobytes; anything far larger is refused.
    public static let maximumFeedBytes = 256 * 1024

    /// Reads `{"releases": [...]}`.
    public static func decode(_ data: Data) throws -> [Release] {
        struct Feed: Decodable { let releases: [Release] }
        guard data.count <= maximumFeedBytes else { throw URLError(.dataLengthExceedsMaximum) }
        return try JSONDecoder().decode(Feed.self, from: data).releases
    }

    /// Builds after `code`, newest first.
    public static func newer(than code: Int, in releases: [Release]) -> [Release] {
        releases.filter { $0.code > code }.sorted { $0.code > $1.code }
    }
}
