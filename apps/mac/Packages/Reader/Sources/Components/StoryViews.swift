import AppKit
import Domain
import SwiftUI

/// The first story of an edition, with everything about it.
struct LeadStory: View {
    let story: Story
    let isWide: Bool
    @Environment(Paper.self) private var paper
    @Environment(\.openURL) private var openURL
    @State private var isHovered = false

    var body: some View {
        let isLess = paper.wantsLess(story)
        VStack(alignment: .leading, spacing: 14) {
            Picture(address: story.item.imageUrl, pixels: 1600, keepsPlace: true, isFaded: paper.mark(story).read)
            HStack(spacing: 8) {
                Tag(text: "Tin đầu trang", isStrong: true)
                Tag(text: story.item.topic.name)
            }
            Headline(story: story, font: isWide ? Theme.lead : Theme.leadNarrow, isHovered: isHovered)
                .tracking(isWide ? -0.7 : -0.5)
                .onHover { isHovered = $0 }
            Text(story.item.summary)
                .font(Theme.summary)
                .lineSpacing(7)
                .fixedSize(horizontal: false, vertical: true)
                .textSelection(.enabled)
            VStack(alignment: .leading, spacing: 4) {
                Origin(story: story)
                if !story.item.reason.isEmpty {
                    Text("\(story.item.reason).").font(Theme.small).foregroundStyle(Theme.inkSoft)
                }
            }
            Flow {
                Button("Mở bài gốc") { paper.open(story, with: openURL) }.buttonStyle(.paperPrimary)
                LaterButton(story: story)
                Button(isLess ? "Sẽ bớt từ sáng mai" : "Bớt tin kiểu này") { paper.setLess(story, !isLess) }
                    .accessibilityAddTraits(isLess ? .isSelected : [])
            }
        }
        .storyMenu(story, paper)
    }
}

/// The first story of a topic: a large picture and the summary.
struct MainStory: View {
    let story: Story
    /// The picture beside the text instead of above it.
    let isBeside: Bool
    @Environment(Paper.self) private var paper

    var body: some View {
        StoryRow(story: story) { isHovered in
            let layout =
                isBeside
                ? AnyLayout(HStackLayout(alignment: .top, spacing: 20))
                : AnyLayout(VStackLayout(alignment: .leading, spacing: 12))
            layout {
                Picture(
                    address: story.item.imageUrl,
                    keepsPlace: true,
                    isZoomed: isHovered,
                    isFaded: paper.mark(story).read
                )
                .frame(width: isBeside ? 220 : nil)
                VStack(alignment: .leading, spacing: 8) {
                    Headline(story: story, font: Theme.story, isHovered: isHovered)
                    if !story.item.summary.isEmpty {
                        Text(story.item.summary).lineSpacing(4).fixedSize(horizontal: false, vertical: true)
                    }
                    Foot(story: story)
                }
            }
        }
    }
}

/// Any other story: its title, with a small picture beside it.
struct ShortStory: View {
    let story: Story
    var font = Theme.shortStory
    @Environment(Paper.self) private var paper

    var body: some View {
        StoryRow(story: story) { isHovered in
            HStack(alignment: .top, spacing: 14) {
                VStack(alignment: .leading, spacing: 4) {
                    Headline(story: story, font: font, isHovered: isHovered)
                    Foot(story: story)
                }
                if story.item.imageUrl != nil {
                    Picture(
                        address: story.item.imageUrl,
                        ratio: 4 / 3,
                        pixels: 240,
                        isZoomed: isHovered,
                        isFaded: paper.mark(story).read
                    )
                    .frame(width: 88)
                }
            }
        }
    }
}

/// Stories under each other. Rows reach out of the column, so their text lines up with it and the
/// hover has room.
struct StoryRows<Row: View>: View {
    let stories: [Story]
    @ViewBuilder let row: (Story) -> Row

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            ForEach(stories) { story in
                if story != stories.first { Rule().padding(.horizontal, StoryRow<EmptyView>.inset) }
                row(story)
            }
        }
        .padding(.horizontal, -StoryRow<EmptyView>.inset)
    }
}

/// Opens the story wherever it is clicked.
private struct StoryRow<Content: View>: View {
    static var inset: CGFloat { 12 }

    let story: Story
    @ViewBuilder let content: (_ isHovered: Bool) -> Content
    @Environment(Paper.self) private var paper
    @Environment(\.openURL) private var openURL
    @State private var isHovered = false

    var body: some View {
        content(isHovered)
            .padding(Self.inset)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(isHovered ? Theme.hover : .clear, in: .rect(cornerRadius: Theme.rowRadius))
            .contentShape(.rect)
            .onTapGesture { paper.open(story, with: openURL) }
            .onHover { isHovered = $0 }
            .animation(.easeOut(duration: 0.15), value: isHovered)
            .storyMenu(story, paper)
    }
}

/// The title, which opens the original in the browser. Lighter once read.
private struct Headline: View {
    let story: Story
    let font: Font
    let isHovered: Bool
    @Environment(Paper.self) private var paper
    @Environment(\.openURL) private var openURL

    var body: some View {
        let isRead = paper.mark(story).read
        Button {
            paper.open(story, with: openURL)
        } label: {
            Text(story.item.title)
                .font(font)
                .multilineTextAlignment(.leading)
                .fixedSize(horizontal: false, vertical: true)
                .foregroundStyle(isHovered ? Theme.accent : isRead ? Theme.inkSoft : Theme.ink)
        }
        .buttonStyle(.plain)
        .pointerStyle(.link)
        .animation(.easeOut(duration: 0.22), value: isRead)
        .help(story.item.url.text)
        .accessibilityAddTraits([.isLink, .isHeader])
        .accessibilityValue(isRead ? "Đã đọc" : "")
    }
}

private struct Tag: View {
    let text: String
    var isStrong = false

    var body: some View {
        Text(text)
            .font(Theme.tag)
            .foregroundStyle(isStrong ? Theme.onAccent : Theme.onAccentSoft)
            .padding(.horizontal, 12)
            .padding(.vertical, 4)
            .background(isStrong ? Theme.accent : Theme.accentSoft, in: .capsule)
    }
}

private struct LaterButton: View {
    let story: Story
    @Environment(Paper.self) private var paper

    var body: some View {
        let isLater = paper.mark(story).later
        Button(isLater ? "Đã lưu" : "Đọc sau", systemImage: isLater ? "bookmark.fill" : "bookmark") {
            paper.setLater(story, !isLater)
        }
        .bouncing(isLater)
        .accessibilityAddTraits(isLater ? .isSelected : [])
    }
}

private struct Foot: View {
    let story: Story
    @Environment(Paper.self) private var paper

    var body: some View {
        let isLater = paper.mark(story).later
        HStack(spacing: 12) {
            Origin(story: story)
            Spacer(minLength: 0)
            Bookmark(title: story.item.title, isOn: isLater) { paper.setLater(story, !isLater) }
                .padding(.vertical, -6)
                .padding(.trailing, -8)
        }
    }
}

/// Which papers ran it, and when.
private struct Origin: View {
    let story: Story
    @Environment(Paper.self) private var paper

    var body: some View {
        let item = story.item
        Flow(spacing: 4) {
            Text("\(item.sourceName), \(item.publishedAt.clock)\(paper.mark(story).read ? ", đã đọc" : "")")
            ForEach(item.alsoIn, id: \.url) { copy in
                Link("- cũng có trên \(copy.sourceName)", destination: copy.url.url)
                    .buttonStyle(.plain)
                    .pointerStyle(.link)
            }
        }
        .font(Theme.small)
        .foregroundStyle(Theme.inkSoft)
    }
}

extension Paper {
    fileprivate func open(_ story: Story, with openURL: OpenURLAction) {
        setRead(story)
        openURL(story.item.url.url)
    }
}

extension View {
    fileprivate func storyMenu(_ story: Story, _ paper: Paper) -> some View {
        contextMenu {
            let isLess = paper.wantsLess(story)
            Button(isLess ? "Giữ tin kiểu này như cũ" : "Bớt tin kiểu này") { paper.setLess(story, !isLess) }
            Divider()
            Button("Chép link") {
                NSPasteboard.general.clearContents()
                NSPasteboard.general.setString(story.item.url.text, forType: .string)
            }
            ShareLink("Chia sẻ...", item: story.item.url.url)
        }
    }
}
