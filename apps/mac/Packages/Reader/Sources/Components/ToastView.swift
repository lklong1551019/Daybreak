import SwiftUI

/// What the reader just did, with a way back, over the bottom of the window.
struct ToastView: View {
    @Environment(Paper.self) private var paper
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        ZStack {
            if let toast = paper.toast {
                HStack(spacing: 14) {
                    Text(toast.text)
                    Button("Hoàn tác") { paper.undo() }
                        .buttonStyle(.plain)
                        .fontWeight(.semibold)
                        .underline()
                        .pointerStyle(.link)
                }
                .font(Theme.control)
                .foregroundStyle(Theme.paper)
                .padding(.horizontal, 18)
                .frame(minHeight: 44)
                .background(Theme.ink, in: .capsule)
                .shadow(color: .black.opacity(0.28), radius: 14, y: 8)
                .padding(24)
                .transition(reduceMotion ? .opacity : .offset(y: 24).combined(with: .opacity))
                .task(id: toast.id) {
                    do { try await Task.sleep(for: .seconds(4)) } catch { return }
                    paper.dismiss(toast)
                }
            }
        }
        .animation(.smooth(duration: 0.26), value: paper.toast?.id)
        .onChange(of: paper.toast?.id) {
            if let text = paper.toast?.text { AccessibilityNotification.Announcement(text).post() }
        }
    }
}
