import Foundation

/// An http or https address, kept exactly as written: two apps compare these texts.
public struct WebAddress: Hashable, Sendable {
    public let text: String
    public let url: URL

    public init?(_ text: String) {
        let text = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let url = URL(string: text),
            let scheme = url.scheme?.lowercased(), ["http", "https"].contains(scheme),
            let host = url.host(), !host.isEmpty
        else { return nil }
        self.text = text
        self.url = url
    }

    public var isSecure: Bool { url.scheme?.lowercased() == "https" }
    /// `localhost` and half-typed names are no place for news.
    public var isPublic: Bool { url.host()?.contains(".") ?? false }
}

extension WebAddress: Codable {
    public init(from decoder: any Decoder) throws {
        let container = try decoder.singleValueContainer()
        guard let address = WebAddress(try container.decode(String.self)) else {
            throw DecodingError.dataCorruptedError(in: container, debugDescription: "not a web address")
        }
        self = address
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.singleValueContainer()
        try container.encode(text)
    }
}
