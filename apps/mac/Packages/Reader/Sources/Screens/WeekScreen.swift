import Domain
import SwiftUI

struct WeekScreen: View {
    private static let titlesPerDay = 4
    @Environment(Paper.self) private var paper

    var body: some View {
        Page(title: "7 ngày qua", detail: "Tin cũ hơn 7 ngày được xóa hẳn khỏi Google Drive.") {
            if paper.contents.editions.isEmpty { Text("Chưa có số báo nào.") }
            ForEach(paper.contents.editions, id: \.day) { edition in
                HStack(alignment: .top, spacing: 24) {
                    VStack(alignment: .leading, spacing: 4) {
                        NavigationLink(value: edition.day) {
                            Text("\(edition.day.weekday), \(edition.day.short)").font(Theme.heading)
                        }
                        .buttonStyle(.plain)
                        .pointerStyle(.link)
                        Text("\(edition.items.count) tin").font(Theme.small).foregroundStyle(.secondary)
                    }
                    .frame(width: 200, alignment: .leading)
                    VStack(alignment: .leading, spacing: 8) {
                        ForEach(edition.items.prefix(Self.titlesPerDay)) { Text($0.title) }
                        NavigationLink("Xem cả số báo", value: edition.day)
                            .buttonStyle(.link)
                            .foregroundStyle(Theme.accent)
                    }
                    Spacer(minLength: 0)
                }
                Divider()
            }
            if !paper.contents.unreadable.isEmpty {
                let days = paper.contents.unreadable.map(\.short).joined(separator: ", ")
                Notice(text: "Không đọc được số báo ngày \(days). Hãy cập nhật app.")
            }
        }
    }
}

struct LaterScreen: View {
    @Environment(Paper.self) private var paper

    var body: some View {
        let saved = paper.contents.editions.saved(paper.reader.reading)
        Page(title: "Đọc sau", detail: "Tin để dành cũng hết hạn sau 7 ngày, cùng với số báo của nó.") {
            if saved.isEmpty { Text("Chưa có tin nào. Bấm \"Đọc sau\" ở một tin để để dành.") }
            VStack(alignment: .leading, spacing: 0) {
                ForEach(saved.map { Story(day: $0.day, item: $0.item) }) { LineStory(story: $0) }
            }
        }
    }
}
