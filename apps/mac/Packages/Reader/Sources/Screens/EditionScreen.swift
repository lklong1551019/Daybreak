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
    let edition: Edition
    var isLate = false
    @ViewBuilder let end: End
    @State private var room = Room.large

    var body: some View {
        let (lead, groups) = edition.layout
        ScrollView {
            VStack(alignment: .leading, spacing: 28) {
                if isLate { Notice(text: "Số báo hôm nay chưa ra. Đây là số mới nhất đang có.") }
                Masthead(
                    day: edition.day,
                    detail: "\(edition.items.count) tin được chọn, đọc hết trong \(edition.readingMinutes) phút"
                )
                front(lead, groups.first)
                if groups.count > 1 {
                    LazyVGrid(
                        columns: [GridItem(.adaptive(minimum: 420), spacing: 40, alignment: .top)],
                        alignment: .leading,
                        spacing: 32
                    ) {
                        ForEach(groups.dropFirst(), id: \.topic) { topic($0, isBeside: true) }
                    }
                }
                Rule(color: Theme.rule, height: 2)
                HStack {
                    Text("Hết số báo.")
                    end
                }
                .font(Theme.end)
            }
            .pageFrame()
        }
        // The window's width, never the content's: content that is sized by its own width draws itself again and again.
        .onGeometryChange(for: Room.self) {
            Room(width: $0.size.width)
        } action: {
            room = $0
        }
    }

    /// The lead, and the best topic beside it when there is room.
    private func front(_ lead: Edition.Item?, _ group: Edition.TopicGroup?) -> some View {
        let layout =
            room == .narrow
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: 28))
            : AnyLayout(FrontLayout())
        return layout {
            if let lead {
                LeadStory(story: story(lead), isWide: room == .large).frame(maxWidth: .infinity, alignment: .leading)
            }
            if let group { topic(group, isBeside: false) }
        }
    }

    private func topic(_ group: Edition.TopicGroup, isBeside: Bool) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Rule(color: Theme.rule)
            HStack(alignment: .firstTextBaseline) {
                Text(group.topic.name).font(Theme.label).accessibilityAddTraits(.isHeader)
                Spacer()
                Text("\(group.items.count) tin").font(Theme.small).foregroundStyle(Theme.inkSoft)
            }
            .padding(.top, 4)
            StoryRows(stories: group.items.map(story)) { story in
                if story.item == group.items.first {
                    MainStory(story: story, isBeside: isBeside)
                } else {
                    ShortStory(story: story)
                }
            }
        }
    }

    private func story(_ item: Edition.Item) -> Story { Story(day: edition.day, item: item) }
}

/// How much fits beside each other in the window.
private enum Room {
    case narrow
    case twoColumns
    /// Two columns, and a large title on the lead.
    case large

    init(width: CGFloat) {
        self = width < 824 ? .narrow : width < 1004 ? .twoColumns : .large
    }
}

/// The lead on two thirds of the width, the topic on the rest.
private struct FrontLayout: Layout {
    private static let spacing: CGFloat = 40

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.replacingUnspecifiedDimensions(by: CGSize(width: 1000, height: 0)).width
        let heights = zip(subviews, Self.columns(width, count: subviews.count))
            .map { $0.sizeThatFits(ProposedViewSize(width: $1.width, height: nil)).height }
        return CGSize(width: width, height: heights.max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (subview, column) in zip(subviews, Self.columns(bounds.width, count: subviews.count)) {
            subview.place(
                at: CGPoint(x: bounds.minX + column.x, y: bounds.minY),
                proposal: ProposedViewSize(width: column.width, height: nil)
            )
        }
    }

    private static func columns(_ width: CGFloat, count: Int) -> [(x: CGFloat, width: CGFloat)] {
        guard count > 1 else { return [(0, width)] }
        let third = max(0, (width - spacing) / 3)
        return [(0, 2 * third), (2 * third + spacing, third)]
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
        VStack(alignment: .leading, spacing: 14) {
            Rule(color: Theme.rule, height: 2)
            HStack(alignment: .lastTextBaseline) {
                Text("Bản Tin Sáng")
                    .font(Theme.nameplate)
                    .tracking(-1.3)
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                    .accessibilityAddTraits(.isHeader)
                Spacer()
                VStack(alignment: .trailing, spacing: 2) {
                    Text(day.long)
                    Text(detail)
                }
                .multilineTextAlignment(.trailing)
                .foregroundStyle(Theme.inkSoft)
            }
        }
    }
}
