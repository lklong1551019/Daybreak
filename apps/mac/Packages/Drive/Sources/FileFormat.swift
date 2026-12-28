import Domain
import Foundation

/// The JSON files in Drive, as `packages/contracts` defines them. `packages/contracts/fixtures`
/// holds examples both sides must read and write the same way.
enum FileFormat {
    static func decode<Body: Decodable>(_ type: Body.Type, from data: Data) throws(LibraryError) -> Body {
        do {
            return try decoder.decode(Versioned<Body>.self, from: data).body
        } catch {
            // The cause can quote the file, so it goes no further.
            throw .unreadable
        }
    }

    static func encode(_ body: some Encodable) throws(LibraryError) -> Data {
        do {
            return try encoder.encode(Versioned(body: body))
        } catch {
            throw .failed
        }
    }

    static let decoder = {
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .custom { decoder in
            let container = try decoder.singleValueContainer()
            let text = try container.decode(String.self)
            if let date = (try? withMillis.parse(text)) ?? (try? Date.ISO8601FormatStyle().parse(text)) {
                return date
            }
            throw DecodingError.dataCorruptedError(in: container, debugDescription: "not an instant")
        }
        return decoder
    }()

    static let encoder = {
        let encoder = JSONEncoder()
        encoder.outputFormatting = .withoutEscapingSlashes
        encoder.dateEncodingStrategy = .custom { date, encoder in
            var container = encoder.singleValueContainer()
            try container.encode(withMillis.format(date))
        }
        return encoder
    }()

    private static let withMillis = Date.ISO8601FormatStyle(includingFractionalSeconds: true)
}

/// The fields of a file next to its `version`. A newer version is refused, not guessed at.
private struct Versioned<Body> {
    static var current: Int { 1 }
    let body: Body
    enum Key: CodingKey { case version }
}

extension Versioned: Decodable where Body: Decodable {
    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: Key.self)
        guard try container.decode(Int.self, forKey: .version) == Self.current else {
            throw DecodingError.dataCorruptedError(forKey: .version, in: container, debugDescription: "unknown")
        }
        body = try Body(from: decoder)
    }
}

extension Versioned: Encodable where Body: Encodable {
    func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: Key.self)
        try container.encode(Self.current, forKey: .version)
        try body.encode(to: encoder)
    }
}

struct SourcesFile: Codable { let sources: [Source] }
struct ReadingFile: Codable { let marks: [ReadingMark] }
struct InboxFile: Codable { let links: [TasteLink] }
struct SuggestionsFile: Codable { let suggestions: [Suggestion] }
struct UsageFile: Codable { let records: [UsageRecord] }
