import Foundation

extension String {
    /// The words of a text, without punctuation.
    var words: [Substring] { split { !$0.isLetter && !$0.isNumber } }

    var withSingleSpaces: String { split(whereSeparator: \.isWhitespace).joined(separator: " ") }

    /// Two spellings of the same words compare equal.
    func isSameWord(as other: String) -> Bool {
        withSingleSpaces.lowercased() == other.withSingleSpaces.lowercased()
    }
}

extension [String] {
    /// Adds a word, once.
    func adding(_ text: String) -> [String] {
        let word = text.withSingleSpaces
        return word.isEmpty || contains { $0.isSameWord(as: word) } ? self : self + [word]
    }
}
