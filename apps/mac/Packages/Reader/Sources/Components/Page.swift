import SwiftUI

/// A screen other than the paper itself: title, one line about it, content.
struct Page<Content: View>: View {
    let title: String
    let detail: String
    @ViewBuilder let content: Content

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 28) {
                VStack(alignment: .leading, spacing: 8) {
                    Rule(color: Theme.rule, height: 2).padding(.bottom, 10)
                    Text(title).font(Theme.title).tracking(-0.6).accessibilityAddTraits(.isHeader)
                    Text(detail).foregroundStyle(Theme.inkSoft)
                }
                content
            }
            .pageFrame()
        }
    }
}

extension View {
    /// The type, inks, and buttons of the paper.
    func paperStyle() -> some View {
        font(Theme.body).foregroundStyle(Theme.ink).buttonStyle(.paper)
    }

    func pageFrame() -> some View {
        paperStyle()
            .rising()
            .frame(maxWidth: 1160, alignment: .leading)
            .padding(.horizontal, 32)
            .padding(.vertical, 24)
            .frame(maxWidth: .infinity)
    }
}

/// A heading with what belongs to it.
struct Block<Content: View>: View {
    let title: String
    @ViewBuilder let content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(title).font(Theme.heading).accessibilityAddTraits(.isHeader)
            content
        }
    }
}

/// A thin line between things.
struct Rule: View {
    var color = Theme.line
    var height: CGFloat = 1

    var body: some View {
        Rectangle().fill(color).frame(height: height).accessibilityHidden(true)
    }
}

/// A line across the page about something the reader should know.
struct Notice<Actions: View>: View {
    let text: String
    @ViewBuilder var actions: Actions

    var body: some View {
        HStack(spacing: 12) {
            Text(text)
            Spacer(minLength: 0)
            actions
        }
        .paperStyle()
        .padding(.leading, 18)
        .padding(.trailing, 8)
        .padding(.vertical, 6)
        .frame(minHeight: 46)
        .background(Theme.accentSoft, in: .rect(cornerRadius: 23))
    }
}

extension Notice where Actions == EmptyView {
    init(text: String) {
        self.init(text: text) { EmptyView() }
    }
}
