import Domain
import SwiftUI

struct TasteScreen: View {
    @Environment(Paper.self) private var paper

    var body: some View {
        let waiting = paper.reader.inbox.waiting(for: paper.contents.suggestions)
        Page(
            title: "Gu của tôi",
            detail: "Dán một bài để dạy gu. Link được đọc trong lần chạy 6 giờ sáng kế tiếp, "
                + "rồi bạn xác nhận phần đoán được ở đây."
        ) {
            LinkForm()
            ForEach(paper.guesses, id: \.url) { GuessCard(guess: $0) }
            if !waiting.isEmpty {
                Block(title: "Đang chờ đọc") {
                    ForEach(waiting, id: \.url) { WaitingLink(link: $0) }
                }
            }
            Block(title: "Chủ đề") { TopicLevels() }
            Block(title: "Muốn đọc nhiều hơn") { WordList(label: "Thêm điều bạn thích", list: .likes) }
            Block(title: "Muốn đọc ít hơn") { WordList(label: "Thêm điều bạn muốn bớt", list: .dislikes) }
        }
    }
}

private struct LinkForm: View {
    @Environment(Paper.self) private var paper
    @State private var text = ""
    @State private var message = ""

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                TextField("Link bài viết", text: $text, prompt: Text("Link bài viết, https://"))
                    .paperField()
                    .onSubmit { add(.more) }
                Button("Thích kiểu này") { add(.more) }.buttonStyle(.paperPrimary)
                Button("Bớt kiểu này") { add(.less) }
            }
            .frame(maxWidth: 640)
            if !message.isEmpty { Text(message).font(Theme.small).foregroundStyle(Theme.inkSoft) }
        }
    }

    private func add(_ want: Want) {
        guard let url = WebAddress(text), url.isPublic else {
            message = "Đây chưa phải là một link. Link bắt đầu bằng https://"
            return
        }
        paper.change(.inbox(.add(TasteLink(url: url, want: want))))
        text = ""
        message = "Đã thêm. Sáng mai bạn sẽ thấy phần đoán được ở đây."
    }
}

/// What the morning run guessed from one link. Wrong guesses are unticked before saving.
private struct GuessCard: View {
    let guess: Suggestion
    @Environment(Paper.self) private var paper
    @State private var wrong: Set<String> = []

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(guess.want == .more ? "Có vẻ bạn thích" : "Có vẻ bạn muốn bớt").font(Theme.heading)
            Link("Đoán từ \(guess.title)", destination: guess.url.url)
                .buttonStyle(.plain)
                .pointerStyle(.link)
                .foregroundStyle(Theme.inkSoft)
                .multilineTextAlignment(.leading)
            if guess.phrases.isEmpty {
                Text("Trang này không đọc được hoặc có quá ít chữ để đoán.")
            }
            Flow(spacing: 16) {
                ForEach(guess.phrases, id: \.self) { phrase in
                    Toggle(phrase, isOn: isRight(phrase)).toggleStyle(.checkbox)
                }
            }
            HStack {
                if !guess.phrases.isEmpty {
                    Button("Lưu vào gu", action: save)
                        .buttonStyle(.paperPrimary)
                        .disabled(right.isEmpty)
                }
                Button("Bỏ qua", action: close)
            }
        }
        .padding(20)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.accentSoft, in: .rect(cornerRadius: Theme.pictureRadius))
    }

    private var right: [String] { guess.phrases.filter { !wrong.contains($0) } }

    private func isRight(_ phrase: String) -> Binding<Bool> {
        Binding {
            !wrong.contains(phrase)
        } set: { isRight in
            if isRight { wrong.remove(phrase) } else { wrong.insert(phrase) }
        }
    }

    private func save() {
        paper.change(.taste(.learn(right, want: guess.want)))
        close()
    }

    private func close() {
        paper.change(.inbox(.remove(guess.url)))
    }
}

private struct WaitingLink: View {
    let link: TasteLink
    @Environment(Paper.self) private var paper

    var body: some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                Text(link.title ?? link.url.text).lineLimit(2)
                Text(link.want == .more ? "Thích kiểu này" : "Bớt kiểu này")
                    .font(Theme.small)
                    .foregroundStyle(Theme.inkSoft)
            }
            Spacer()
            Button("Bỏ") { paper.change(.inbox(.remove(link.url))) }
                .accessibilityLabel("Bỏ \(link.title ?? link.url.text)")
        }
    }
}

private struct TopicLevels: View {
    private static let names = ["Ẩn", "Ít", "Vừa", "Nhiều"]
    @Environment(Paper.self) private var paper

    var body: some View {
        Grid(alignment: .leading, horizontalSpacing: 24, verticalSpacing: 10) {
            ForEach(Topic.allCases, id: \.self) { topic in
                GridRow {
                    Text(topic.name)
                    Picker(topic.name, selection: level(topic)) {
                        ForEach(Self.names.indices, id: \.self) { Text(Self.names[$0]).tag($0) }
                    }
                    .pickerStyle(.segmented)
                    .labelsHidden()
                    .frame(width: 280)
                }
            }
        }
    }

    /// A weight between two levels, such as the default 0.5, shows as the nearest visible one.
    private func level(_ topic: Topic) -> Binding<Int> {
        let weight = paper.reader.taste.topics[topic] ?? 0
        return Binding {
            weight <= 0 ? 0 : max(1, Int(weight.rounded()))
        } set: { level in
            paper.change(.taste(.setTopic(topic, weight: Double(level))))
        }
    }
}
