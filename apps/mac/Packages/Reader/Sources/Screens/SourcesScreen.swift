import Domain
import SwiftUI

struct SourcesScreen: View {
    @Environment(Paper.self) private var paper

    var body: some View {
        let sources = paper.reader.sources
        let added = sources.filter(\.isAdded)
        Page(
            title: "Nguồn tin",
            detail: "Bật tắt từng nguồn và từng mục. Thay đổi có hiệu lực từ lần chạy 6 giờ sáng kế tiếp."
        ) {
            FeedForm()
            VStack(spacing: 14) {
                ForEach(sources.filter { !$0.isAdded }) { SourceRow(source: $0) }
            }
            if !added.isEmpty {
                Block(title: "Nguồn bạn thêm") {
                    ForEach(added) { SourceRow(source: $0) }
                }
            }
            Block(title: "Từ khóa luôn ẩn") {
                Text("Tin có một trong các từ này ở tiêu đề hoặc mô tả sẽ bị bỏ.").foregroundStyle(Theme.inkSoft)
                WordList(label: "Thêm từ khóa", list: .hiddenKeywords)
            }
        }
    }
}

private struct FeedForm: View {
    @Environment(Paper.self) private var paper
    @State private var text = ""
    @State private var topic = Topic.tech
    @State private var message = ""

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                TextField("Link RSS", text: $text, prompt: Text("Thêm nguồn bằng link RSS, https://"))
                    .paperField()
                    .onSubmit(add)
                Picker("Chủ đề", selection: $topic) {
                    ForEach(Topic.allCases, id: \.self) { Text($0.name) }
                }
                .labelsHidden()
                .fixedSize()
                Button("Thêm nguồn", action: add)
            }
            .frame(maxWidth: 640)
            if !message.isEmpty { Text(message).font(Theme.small).foregroundStyle(Theme.inkSoft) }
        }
    }

    private func add() {
        guard let feed = WebAddress(text), feed.isSecure, feed.isPublic else {
            message = "Link RSS phải bắt đầu bằng https://"
            return
        }
        paper.change(.sources(.addFeed(feed, topic: topic)))
        text = ""
        message = "Đã thêm. Nguồn được đọc thử trong lần chạy 6 giờ sáng kế tiếp."
    }
}

private struct SourceRow: View {
    let source: Source
    @Environment(Paper.self) private var paper

    var body: some View {
        VStack(spacing: 14) {
            HStack(alignment: .top, spacing: 14) {
                Toggle(source.name, isOn: isEnabled)
                    .toggleStyle(.switch)
                    .controlSize(.small)
                    .labelsHidden()
                VStack(alignment: .leading, spacing: 8) {
                    Text(source.name).fontWeight(.semibold)
                    if source.sections.count > 1 {
                        Flow(spacing: 16) {
                            ForEach(source.sections) { section in
                                Toggle(section.name, isOn: isEnabled(section)).toggleStyle(.checkbox)
                            }
                        }
                        .disabled(!source.enabled)
                    }
                }
                Spacer()
                VStack(alignment: .trailing, spacing: 6) {
                    Text(status).font(Theme.small).foregroundStyle(hasFailed ? Theme.warning : Theme.inkSoft)
                    if source.isAdded {
                        Button("Bỏ nguồn này") { paper.change(.sources(.remove(id: source.id))) }
                            .accessibilityLabel("Bỏ \(source.name)")
                    }
                }
            }
            Rule()
        }
    }

    private var isEnabled: Binding<Bool> {
        Binding {
            source.enabled
        } set: {
            paper.change(.sources(.setSource(id: source.id, enabled: $0)))
        }
    }

    private func isEnabled(_ section: Source.Section) -> Binding<Bool> {
        Binding {
            section.enabled
        } set: {
            paper.change(.sources(.setSection(sourceID: source.id, id: section.id, enabled: $0)))
        }
    }

    private var report: RunReport.Source? { paper.contents.state.report?.sources.first { $0.id == source.id } }
    private var hasFailed: Bool { source.enabled && report?.complete == false }

    private var status: String {
        guard source.enabled else { return "Đang tắt" }
        guard let report else { return "Chưa có trong lần chạy gần nhất" }
        if report.complete { return "\(report.articles) tin trong số gần nhất" }
        return report.articles == 0 ? "Lần gần nhất không đọc được" : "\(report.articles) tin, có thể thiếu"
    }
}
