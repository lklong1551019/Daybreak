import SwiftUI
import Updates

@main
struct DaybreakApp: App {
    @State private var updates = UpdateModel(
        version: Bundle.main.text("CFBundleShortVersionString"),
        code: Int(Bundle.main.text("CFBundleVersion")) ?? 0,
        feed: WebReleaseFeed(host: Bundle.main.text("WebHost"))
    )

    var body: some Scene {
        Window("Daybreak", id: "main") {
            MainView(updates: updates)
        }
        .commands {
            CommandGroup(after: .appInfo) { UpdateCommand(updates: updates) }
        }
        Window("Cập nhật", id: UpdateView.windowID) {
            UpdateView(model: updates)
        }
        .windowResizability(.contentSize)
        .defaultLaunchBehavior(.suppressed)
    }
}

/// Stands in for the paper until the app can read editions.
private struct MainView: View {
    let updates: UpdateModel
    @Environment(\.openWindow) private var openWindow

    var body: some View {
        VStack(spacing: 8) {
            Text("Bản Tin Sáng").font(.system(.largeTitle, design: .serif, weight: .bold))
            Text("Số báo sẽ hiện ở đây.").foregroundStyle(.secondary)
        }
        .frame(minWidth: 480, minHeight: 320)
        .task { await updates.watch { openWindow(id: UpdateView.windowID) } }
    }
}

private struct UpdateCommand: View {
    let updates: UpdateModel
    @Environment(\.openWindow) private var openWindow

    var body: some View {
        Button("Kiểm tra bản mới...") {
            openWindow(id: UpdateView.windowID)
            Task { await updates.check() }
        }
    }
}

extension Bundle {
    fileprivate func text(_ key: String) -> String {
        object(forInfoDictionaryKey: key) as? String ?? ""
    }
}
