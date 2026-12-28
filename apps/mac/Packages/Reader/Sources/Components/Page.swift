import SwiftUI

/// A screen other than the paper itself: title, one line about it, content.
struct Page<Content: View>: View {
    let title: String
    let detail: String
    @ViewBuilder let content: Content

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 28) {
                VStack(alignment: .leading, spacing: 6) {
                    Text(title).font(Theme.title).accessibilityAddTraits(.isHeader)
                    Text(detail).foregroundStyle(.secondary)
                }
                content
            }
            .pageFrame()
        }
    }
}

extension View {
    func pageFrame() -> some View {
        font(Theme.body)
            .frame(maxWidth: 1080, alignment: .leading)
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
        .font(Theme.body)
        .padding(.horizontal, 16)
        .padding(.vertical, 10)
        .background(Theme.notice, in: .rect(cornerRadius: Theme.radius))
    }
}

extension Notice where Actions == EmptyView {
    init(text: String) {
        self.init(text: text) { EmptyView() }
    }
}
