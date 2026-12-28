import SwiftUI

/// A round-ended button that gives a little when pressed.
struct PaperButtonStyle: ButtonStyle {
    var isPrimary = false
    @Environment(\.isEnabled) private var isEnabled
    @State private var isHovered = false

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(Theme.control)
            .foregroundStyle(isPrimary ? Theme.onAccent : Theme.ink)
            .padding(.horizontal, 16)
            .frame(minHeight: Theme.controlHeight)
            .background(background, in: .control)
            .overlay { if !isPrimary { RoundedRectangle.control.strokeBorder(Theme.controlLine) } }
            .contentShape(.control)
            .opacity(isEnabled ? 1 : 0.5)
            .onHover { isHovered = $0 }
            .animation(.easeOut(duration: 0.15), value: isHovered)
            .pressed(configuration.isPressed, scale: 0.96)
    }

    private var background: Color {
        if isPrimary { return isHovered ? Theme.accentHover : Theme.accent }
        return isHovered ? Theme.hover : Theme.surface
    }
}

extension ButtonStyle where Self == PaperButtonStyle {
    static var paper: PaperButtonStyle { PaperButtonStyle() }
    static var paperPrimary: PaperButtonStyle { PaperButtonStyle(isPrimary: true) }
}

/// Puts a story aside for later, or takes it back.
struct Bookmark: View {
    let title: String
    let isOn: Bool
    let action: () -> Void

    var body: some View {
        Button("Đọc sau: \(title)", systemImage: isOn ? "bookmark.fill" : "bookmark", action: action)
            .labelStyle(.iconOnly)
            .buttonStyle(BookmarkStyle(isOn: isOn))
            .bouncing(isOn)
            .help(isOn ? "Bỏ khỏi Đọc sau" : "Đọc sau")
            .accessibilityAddTraits(isOn ? .isSelected : [])
    }
}

private struct BookmarkStyle: ButtonStyle {
    let isOn: Bool
    @State private var isHovered = false

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 15))
            .foregroundStyle(isOn || isHovered ? Theme.accent : Theme.inkSoft)
            .frame(width: 34, height: 34)
            .background(isHovered ? Theme.accentSoft : .clear, in: .circle)
            .contentShape(.circle)
            .onHover { isHovered = $0 }
            .animation(.easeOut(duration: 0.15), value: isHovered)
            .pressed(configuration.isPressed, scale: 0.88)
    }
}

extension Shape where Self == RoundedRectangle {
    /// Circular corners: a `Capsule` border shows a tick where its curve meets the side.
    fileprivate static var control: Self { .init(cornerRadius: Theme.controlHeight / 2, style: .circular) }
}

extension View {
    fileprivate func pressed(_ isPressed: Bool, scale: CGFloat) -> some View {
        modifier(Pressed(isPressed: isPressed, scale: scale))
    }

    /// Bounces the symbol when it changes, unless the reader asked for less motion.
    func bouncing(_ isOn: Bool) -> some View { modifier(Bouncing(isOn: isOn)) }

    /// A text field that matches the buttons beside it.
    func paperField() -> some View { modifier(PaperField()) }

    /// Comes in from a little below, once.
    func rising() -> some View { modifier(Rising()) }
}

private struct Pressed: ViewModifier {
    let isPressed: Bool
    let scale: CGFloat
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        content
            .scaleEffect(isPressed && !reduceMotion ? scale : 1)
            .animation(.easeOut(duration: 0.1), value: isPressed)
    }
}

private struct Bouncing: ViewModifier {
    let isOn: Bool
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        content.symbolEffect(.bounce, value: isOn).symbolEffectsRemoved(reduceMotion)
    }
}

private struct PaperField: ViewModifier {
    @FocusState private var isFocused: Bool

    func body(content: Content) -> some View {
        content
            .textFieldStyle(.plain)
            .focused($isFocused)
            .padding(.horizontal, 14)
            .frame(minHeight: Theme.controlHeight)
            .background(Theme.surface, in: .control)
            .overlay {
                RoundedRectangle.control
                    .strokeBorder(isFocused ? Theme.accent : Theme.controlLine, lineWidth: isFocused ? 2 : 1)
            }
    }
}

private struct Rising: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var hasRisen = false

    func body(content: Content) -> some View {
        content
            .opacity(hasRisen || reduceMotion ? 1 : 0)
            .offset(y: hasRisen || reduceMotion ? 0 : 10)
            .onAppear { withAnimation(.smooth(duration: 0.32)) { hasRisen = true } }
    }
}
