import Domain
import SwiftUI

/// Words the reader can add and remove.
struct WordList: View {
    let label: String
    let list: Taste.WordList
    @Environment(Paper.self) private var paper
    @State private var text = ""

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Flow {
                ForEach(paper.reader.taste[list], id: \.self) { word in
                    HStack(spacing: 6) {
                        Text(word)
                        Button("Bỏ \(word)", systemImage: "xmark") {
                            paper.change(.taste(.removeWord(word, from: list)))
                        }
                        .labelStyle(.iconOnly)
                        .buttonStyle(.plain)
                        .imageScale(.small)
                        .foregroundStyle(.secondary)
                    }
                    .padding(.horizontal, 12)
                    .padding(.vertical, 5)
                    .overlay { RoundedRectangle(cornerRadius: 13, style: .circular).strokeBorder(Theme.line) }
                }
            }
            HStack {
                TextField(label, text: $text, prompt: Text(label)).onSubmit(add)
                Button("Thêm", action: add)
            }
            .textFieldStyle(.roundedBorder)
            .frame(maxWidth: 420)
        }
    }

    private func add() {
        guard !text.isEmpty else { return }
        paper.change(.taste(.addWord(text, to: list)))
        text = ""
    }
}
