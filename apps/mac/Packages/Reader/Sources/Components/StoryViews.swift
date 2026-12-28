import AppKit
import Domain
import SwiftUI

/// The first story of an edition, with its whole summary.
struct LeadStory: View {
    let story: Story
    @Environment(Paper.self) private var paper

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Picture(address: story.item.imageUrl, ratio: 2, pixels: 1600)
            Text(story.item.topic.name).font(Theme.label).foregroundStyle(Theme.accent)
            OriginalLink(story: story, font: Theme.lead)
            Text(story.item.summary)
                .font(Theme.summary)
                .lineSpacing(5)
                .fixedSize(horizontal: false, vertical: true)
                .textSelection(.enabled)
            Origin(item: story.item)
            if !story.item.reason.isEmpty {
                Text("\(story.item.reason).").font(Theme.small).foregroundStyle(.secondary)
            }
            HStack {
                OpenButton(story: story)
                StoryActions(story: story)
            }
            .padding(.top, 4)
        }
        .storyMenu(story, paper)
    }
}

/// A story in a list, with a small picture beside it.
struct LineStory: View {
    let story: Story
    @Environment(Paper.self) private var paper

    var body: some View {
        VStack(spacing: 0) {
            HStack(alignment: .top, spacing: 16) {
                StoryText(story: story)
                Spacer(minLength: 0)
                if story.item.imageUrl != nil {
                    Picture(address: story.item.imageUrl, ratio: 4 / 3, pixels: 240).frame(width: 96)
                }
            }
            .padding(.vertical, 14)
            Divider()
        }
        .storyMenu(story, paper)
    }
}

/// A story in a column, with its topic, since columns mix topics.
struct CardStory: View {
    let story: Story
    @Environment(Paper.self) private var paper

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Picture(address: story.item.imageUrl)
            Text(story.item.topic.name).font(Theme.label).foregroundStyle(Theme.accent)
            StoryText(story: story)
        }
        .storyMenu(story, paper)
    }
}

private struct StoryText: View {
    let story: Story

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            OriginalLink(story: story, font: Theme.story)
            if !story.item.summary.isEmpty {
                Text(story.item.summary)
                    .foregroundStyle(.secondary)
                    .lineSpacing(3)
                    .fixedSize(horizontal: false, vertical: true)
            }
            Origin(item: story.item)
            HStack(spacing: 16) { StoryActions(story: story) }
                .buttonStyle(.plain)
                .font(Theme.small)
                .foregroundStyle(.secondary)
        }
    }
}

/// The title, which opens the original in the browser. Lighter once read.
private struct OriginalLink: View {
    let story: Story
    let font: Font
    @Environment(Paper.self) private var paper
    @Environment(\.openURL) private var openURL
    @State private var isHovered = false

    var body: some View {
        Button {
            paper.open(story, with: openURL)
        } label: {
            Text(story.item.title)
                .font(font)
                .underline(isHovered)
                .multilineTextAlignment(.leading)
                .fixedSize(horizontal: false, vertical: true)
                .foregroundStyle(paper.mark(story).read ? .secondary : .primary)
        }
        .buttonStyle(.plain)
        .pointerStyle(.link)
        .onHover { isHovered = $0 }
        .help(story.item.url.text)
        .accessibilityAddTraits([.isLink, .isHeader])
        .accessibilityValue(paper.mark(story).read ? "Đã đọc" : "")
    }
}

private struct OpenButton: View {
    let story: Story
    @Environment(Paper.self) private var paper
    @Environment(\.openURL) private var openURL

    var body: some View {
        Button("Mở bài gốc") { paper.open(story, with: openURL) }
            .buttonStyle(.borderedProminent)
    }
}

/// Read later, and less of this kind.
private struct StoryActions: View {
    let story: Story
    @Environment(Paper.self) private var paper

    var body: some View {
        let (isLater, isLess) = (paper.mark(story).later, paper.wantsLess(story))
        Button(isLater ? "Đã để đọc sau" : "Đọc sau") { paper.setLater(story, !isLater) }
            .accessibilityAddTraits(isLater ? .isSelected : [])
        Button(isLess ? "Sẽ bớt tin kiểu này" : "Bớt tin kiểu này") { paper.setLess(story, !isLess) }
            .accessibilityAddTraits(isLess ? .isSelected : [])
    }
}

/// Which papers ran it, and when.
private struct Origin: View {
    let item: Edition.Item

    var body: some View {
        Flow(spacing: 4) {
            Text("\(item.sourceName), \(item.publishedAt.clock)")
            ForEach(item.alsoIn, id: \.url) { copy in
                Link("- cũng có trên \(copy.sourceName)", destination: copy.url.url)
                    .foregroundStyle(.secondary)
                    .pointerStyle(.link)
            }
        }
        .font(Theme.small)
        .foregroundStyle(.secondary)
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
            Button("Chép link") {
                NSPasteboard.general.clearContents()
                NSPasteboard.general.setString(story.item.url.text, forType: .string)
            }
            ShareLink("Chia sẻ...", item: story.item.url.url)
        }
    }
}
