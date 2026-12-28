import Foundation

public struct Taste: Hashable, Sendable {
    /// 0 hides a topic, 3 wants as much of it as possible.
    public var topics: [Topic: Double]
    public var likes: [String]
    /// A hint for ranking, not a filter.
    public var dislikes: [String]
    /// An article with one of these is dropped.
    public var hiddenKeywords: [String]

    public enum WordList: String, Codable, Sendable {
        case likes, dislikes, hiddenKeywords
    }

    public subscript(list: WordList) -> [String] {
        get {
            switch list {
            case .likes: likes
            case .dislikes: dislikes
            case .hiddenKeywords: hiddenKeywords
            }
        }
        set {
            switch list {
            case .likes: likes = newValue
            case .dislikes: dislikes = newValue
            case .hiddenKeywords: hiddenKeywords = newValue
            }
        }
    }
}

extension Taste: Codable {
    public init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        topics = try container.decode([Topic: Double].self, forKey: .topics)
        likes = try container.decode([String].self, forKey: .likes)
        dislikes = try container.decodeIfPresent([String].self, forKey: .dislikes) ?? []
        hiddenKeywords = try container.decode([String].self, forKey: .hiddenKeywords)
        guard topics.count == Topic.allCases.count, topics.values.allSatisfy((0...3).contains) else {
            throw DecodingError.dataCorruptedError(
                forKey: .topics,
                in: container,
                debugDescription: "every topic needs a weight from 0 to 3"
            )
        }
    }
}

public enum TasteChange: Codable, Hashable, Sendable {
    case setTopic(Topic, weight: Double)
    case addWord(String, to: Taste.WordList)
    case removeWord(String, from: Taste.WordList)
    /// What the reader agreed to. A phrase leaves the other list, so the two never disagree.
    case learn([String], want: Want)

    func apply(to taste: Taste) -> Taste {
        var taste = taste
        switch self {
        case .setTopic(let topic, let weight):
            taste.topics[topic] = weight
        case .addWord(let word, let list):
            taste[list] = taste[list].adding(word)
        case .removeWord(let word, let list):
            taste[list].removeAll { $0 == word }
        case .learn(let phrases, let want):
            let (target, other): (Taste.WordList, Taste.WordList) =
                want == .more ? (.likes, .dislikes) : (.dislikes, .likes)
            taste[target] = phrases.reduce(taste[target]) { $0.adding($1) }
            taste[other].removeAll { word in phrases.contains { $0.isSameWord(as: word) } }
        }
        return taste
    }
}
