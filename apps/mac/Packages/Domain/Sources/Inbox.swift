/// Whether the reader wants more news like a link, or less.
public enum Want: String, Codable, Sendable {
    case more, less
}

/// A link the reader gave to teach the paper their taste. It stays until they answer the guess.
public struct TasteLink: Codable, Hashable, Sendable {
    public let url: WebAddress
    public let want: Want
    public let title: String?

    public init(url: WebAddress, want: Want, title: String? = nil) {
        self.url = url
        self.want = want
        self.title = title
    }
}

/// What the morning run made of a link.
public struct Suggestion: Codable, Hashable, Sendable {
    public let url: WebAddress
    public let want: Want
    public let title: String
    /// Empty when the link says too little.
    public let phrases: [String]

    public init(url: WebAddress, want: Want, title: String, phrases: [String]) {
        self.url = url
        self.want = want
        self.title = title
        self.phrases = phrases
    }

    func isAbout(_ link: TasteLink) -> Bool { url == link.url && want == link.want }
}

public enum InboxChange: Codable, Hashable, Sendable {
    /// One link is listed once, with the latest wish.
    case add(TasteLink)
    case remove(WebAddress)

    func apply(to links: [TasteLink]) -> [TasteLink] {
        switch self {
        case .add(let link): links.filter { $0.url != link.url } + [link]
        case .remove(let url): links.filter { $0.url != url }
        }
    }
}

extension [TasteLink] {
    /// Links no run has read yet.
    public func waiting(for suggestions: [Suggestion]) -> [TasteLink] {
        filter { link in !suggestions.contains { $0.isAbout(link) } }
    }

    /// Guesses the reader has not answered yet.
    public func open(_ suggestions: [Suggestion]) -> [Suggestion] {
        compactMap { link in suggestions.first { $0.isAbout(link) } }
    }
}
