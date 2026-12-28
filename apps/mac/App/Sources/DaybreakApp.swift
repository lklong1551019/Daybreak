import Domain
import Drive
import Reader
import SwiftUI
import Updates

@main
struct DaybreakApp: App {
    @State private var updates = UpdateModel(
        version: Bundle.main.text("CFBundleShortVersionString"),
        code: Int(Bundle.main.text("CFBundleVersion")) ?? 0,
        feed: GitHubReleaseFeed()
    )

    @State private var paper: Paper = isDemo ? .demo : .live

    var body: some Scene {
        Window("Daybreak", id: "main") {
            MainView(paper: paper, updates: updates)
        }
        .defaultSize(width: 1280, height: 880)
        .commands {
            CommandGroup(after: .appInfo) { UpdateCommand(updates: updates) }
            CommandGroup(replacing: .newItem) { PaperCommands(paper: paper) }
        }
        Window("Cập nhật", id: UpdateView.windowID) {
            UpdateView(model: updates)
        }
        .windowResizability(.contentSize)
        .defaultLaunchBehavior(.suppressed)
    }
}

/// `open -a Daybreak --args --demo`: an invented paper, without an account.
private let isDemo = CommandLine.arguments.contains("--demo")

extension Paper {
    fileprivate static var live: Paper {
        let auth = GoogleAuth(
            client: GoogleClient(id: Bundle.main.text("GoogleClientID")),
            keychainService: Bundle.main.bundleIdentifier ?? "Daybreak"
        )
        return Paper(account: auth, library: DriveLibrary(auth: auth), snapshots: FileSnapshotStore())
    }

    fileprivate static var demo: Paper {
        Paper(
            account: DemoAccount(),
            library: DemoLibrary(today: Day(containing: .now)),
            snapshots: MemorySnapshotStore()
        )
    }
}

private struct MainView: View {
    let paper: Paper
    let updates: UpdateModel
    @Environment(\.openWindow) private var openWindow

    var body: some View {
        Group {
            if isDemo {
                ReaderView(paper: paper).environment(\.pictures, DemoPictures())
            } else {
                ReaderView(paper: paper)
            }
        }
        .task { await updates.watch { openWindow(id: UpdateView.windowID) } }
    }
}

private struct PaperCommands: View {
    let paper: Paper

    var body: some View {
        Button("Tải lại") { Task { await paper.load() } }
            .keyboardShortcut("r")
            .disabled(paper.isSignedIn != true || paper.isLoading)
        Button("Đăng xuất Google") { Task { await paper.signOut() } }
            .disabled(paper.isSignedIn != true)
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
