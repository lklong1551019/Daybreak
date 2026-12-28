import AppKit
import Domain
import SwiftUI
import Testing

@testable import Reader

@MainActor
struct ResizeTests {
    private let today = Day("2026-12-28")!

    /// A layout that feeds on its own size draws thousands of times here and holds the app.
    @Test func theWindowResizesWithoutHoldingTheApp() async throws {
        let paper = Paper(
            account: DemoAccount(),
            library: DemoLibrary(today: today),
            snapshots: MemorySnapshotStore()
        )
        await paper.start()
        let view = TodayScreen(showWeek: {}).environment(paper).environment(\.pictures, DemoPictures())
        // Off the screen, but shown: macOS does not animate a hidden window.
        let window = NSWindow(
            contentRect: CGRect(x: -5000, y: 0, width: 1280, height: 800),
            styleMask: [.borderless, .resizable],
            backing: .buffered,
            defer: false
        )
        window.isReleasedWhenClosed = false
        window.contentView = NSHostingView(rootView: view)
        // The main thread never comes back from such a layout, so the check is made off it.
        let watch = Task.detached {
            try await Task.sleep(for: .seconds(10))
            fatalError("The window is still laying itself out after 10 seconds")
        }
        window.orderBack(nil)
        defer { window.close() }
        try await Task.sleep(for: .milliseconds(100))
        for width in [1000, 1500] {
            window.setFrame(CGRect(x: -5000, y: 0, width: width, height: 800), display: true, animate: true)
        }
        watch.cancel()
    }
}
