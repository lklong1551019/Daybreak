import Domain
import SwiftUI

/// Today's paper, or the newest there is.
struct TodayScreen: View {
    let showWeek: () -> Void
    @Environment(Paper.self) private var paper

    var body: some View {
        if let newest = paper.contents.editions.first {
            EditionPage(edition: newest, isLate: newest.day != paper.today) {
                Button("Xem 7 ngày qua", action: showWeek).buttonStyle(.link).foregroundStyle(Theme.accent)
            }
        } else {
            EmptyEdition(
                day: paper.today,
                detail: paper.isLoading
                    ? "Đang lấy số báo từ Google Drive..."
                    : "Chưa có số báo nào. Số đầu tiên ra sau lần chạy 6 giờ sáng."
            )
        }
    }
}

struct DayScreen: View {
    let day: Day
    @Environment(Paper.self) private var paper

    var body: some View {
        if let edition = paper.contents.editions.first(where: { $0.day == day }) {
            EditionPage(edition: edition) { EmptyView() }.navigationTitle(day.short)
        } else {
            EmptyEdition(day: day, detail: "Số báo này không còn. Tin chỉ được giữ 7 ngày.")
        }
    }
}

private struct EditionPage<End: View>: View {
    private static var topicsBesideLead: Int { 2 }
    private static var widthForTwoColumns: CGFloat { 760 }

    let edition: Edition
    var isLate = false
    @ViewBuilder let end: End
    @State private var width: CGFloat = 1000

    var body: some View {
        let (lead, groups) = edition.layout
        let below = groups.dropFirst(Self.topicsBesideLead).flatMap(\.items)
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                if isLate { Notice(text: "Số báo hôm nay chưa ra. Đây là số mới nhất đang có.") }
                Masthead(
                    day: edition.day,
                    detail: "\(edition.items.count) tin được chọn, đọc hết trong \(edition.readingMinutes) phút"
                )
                front(lead, groups.prefix(Self.topicsBesideLead))
                if !below.isEmpty {
                    Divider()
                    LazyVGrid(
                        columns: [GridItem(.adaptive(minimum: 220), spacing: 28, alignment: .top)],
                        alignment: .leading,
                        spacing: 28
                    ) {
                        ForEach(below.map(story)) { CardStory(story: $0) }
                    }
                }
                Rectangle().frame(height: 2).accessibilityHidden(true)
                HStack {
                    Text("Hết số báo.")
                    end
                }
            }
            .onGeometryChange(for: CGFloat.self) {
                $0.size.width
            } action: {
                width = $0
            }
            .pageFrame()
        }
    }

    private func story(_ item: Edition.Item) -> Story { Story(day: edition.day, item: item) }

    private func front(_ lead: Edition.Item?, _ groups: ArraySlice<Edition.TopicGroup>) -> some View {
        let isWide = width >= Self.widthForTwoColumns
        let layout =
            isWide
            ? AnyLayout(HStackLayout(alignment: .top, spacing: 36))
            : AnyLayout(VStackLayout(alignment: .leading, spacing: 28))
        return layout {
            if let lead { LeadStory(story: story(lead)).frame(maxWidth: .infinity, alignment: .leading) }
            VStack(alignment: .leading, spacing: 24) {
                ForEach(groups, id: \.topic) { group in
                    VStack(alignment: .leading, spacing: 0) {
                        Text(group.topic.name)
                            .font(Theme.label)
                            .padding(.bottom, 8)
                            .accessibilityAddTraits(.isHeader)
                        Rectangle().frame(height: 1).accessibilityHidden(true)
                        ForEach(group.items.map(story)) { LineStory(story: $0) }
                    }
                }
            }
            .frame(width: isWide ? width * 0.36 : nil)
        }
    }
}

private struct EmptyEdition: View {
    let day: Day
    let detail: String

    var body: some View {
        ScrollView { Masthead(day: day, detail: detail).pageFrame() }
    }
}

private struct Masthead: View {
    let day: Day
    let detail: String

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Rectangle().frame(height: 3).accessibilityHidden(true)
            HStack(alignment: .lastTextBaseline) {
                Text("Bản Tin Sáng")
                    .font(Theme.nameplate)
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                    .accessibilityAddTraits(.isHeader)
                Spacer()
                VStack(alignment: .trailing, spacing: 2) {
                    Text(day.long)
                    Text(detail)
                }
                .foregroundStyle(.secondary)
            }
            Rectangle().frame(height: 1).accessibilityHidden(true)
        }
    }
}
