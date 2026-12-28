import Foundation

public struct Source: Codable, Hashable, Identifiable, Sendable {
    public enum Kind: String, Codable, Sendable {
        case rss
        case hackerNews = "hacker-news"
    }

    public struct Section: Codable, Hashable, Identifiable, Sendable {
        public let id: String
        public let name: String
        /// Feed address. Hacker News has none.
        public let url: WebAddress?
        public let topic: Topic
        public var enabled: Bool
    }

    public let id: String
    public let name: String
    public let kind: Kind
    public var enabled: Bool
    public var sections: [Section]

    /// Added by the reader, so it can be removed; the built-in ones can only be switched off.
    public var isAdded: Bool { id.hasPrefix("https://") }
}

public enum SourcesChange: Codable, Hashable, Sendable {
    case setSource(id: String, enabled: Bool)
    case setSection(sourceID: String, id: String, enabled: Bool)
    /// A feed already listed is switched on instead.
    case addFeed(WebAddress, topic: Topic)
    case remove(id: String)

    func apply(to sources: [Source]) -> [Source] {
        var sources = sources
        switch self {
        case .setSource(let id, let enabled):
            if let index = sources.firstIndex(where: { $0.id == id }) { sources[index].enabled = enabled }
        case .setSection(let sourceID, let id, let enabled):
            guard let index = sources.firstIndex(where: { $0.id == sourceID }),
                let section = sources[index].sections.firstIndex(where: { $0.id == id })
            else { break }
            sources[index].sections[section].enabled = enabled
        case .addFeed(let address, let topic):
            for index in sources.indices {
                if let section = sources[index].sections.firstIndex(where: { $0.url == address }) {
                    sources[index].enabled = true
                    sources[index].sections[section].enabled = true
                    return sources
                }
            }
            sources.append(Self.source(for: address, topic: topic))
        case .remove(let id):
            sources.removeAll { $0.id == id }
        }
        return sources
    }

    private static func source(for address: WebAddress, topic: Topic) -> Source {
        let host = address.url.host() ?? address.text
        let section = Source.Section(id: "all", name: "Tất cả", url: address, topic: topic, enabled: true)
        return Source(
            id: address.text,
            name: host.hasPrefix("www.") ? String(host.dropFirst(4)) : host,
            kind: .rss,
            enabled: true,
            sections: [section]
        )
    }
}
