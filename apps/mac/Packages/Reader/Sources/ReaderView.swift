import AppKit
import Domain
import SwiftUI

/// What the sidebar can show. A single day opens from "7 ngày qua".
enum Place: Hashable, CaseIterable {
    case today, week, later, taste, sources, usage

    var name: String {
        switch self {
        case .today: "Hôm nay"
        case .week: "7 ngày qua"
        case .later: "Đọc sau"
        case .taste: "Gu của tôi"
        case .sources: "Nguồn tin"
        case .usage: "Token"
        }
    }

    var icon: String {
        switch self {
        case .today: "newspaper"
        case .week: "calendar"
        case .later: "bookmark"
        case .taste: "heart"
        case .sources: "antenna.radiowaves.left.and.right"
        case .usage: "chart.bar"
        }
    }
}

/// The main window: the sign-in page, or the paper.
public struct ReaderView: View {
    private let paper: Paper
    @Environment(\.scenePhase) private var scenePhase

    public init(paper: Paper) {
        self.paper = paper
    }

    public var body: some View {
        Group {
            switch paper.isSignedIn {
            case nil: Color.clear
            case false?: SignInScreen()
            case true?: PaperWindow()
            }
        }
        .frame(minWidth: 720, minHeight: 480)
        .background(Theme.paper)
        .tint(Theme.accent)
        .environment(paper)
        .task {
            await paper.start()
            await paper.keepLooking()
        }
        .onChange(of: scenePhase) { _, phase in
            if phase == .active { Task { await paper.loadIfStale() } }
        }
    }
}

private struct PaperWindow: View {
    @Environment(Paper.self) private var paper
    @State private var place: Place? = .today
    @State private var days: [Day] = []

    var body: some View {
        NavigationSplitView {
            List(Place.allCases, id: \.self, selection: $place) { place in
                Label(place.name, systemImage: place.icon)
                    .badge(badge(place))
            }
            .navigationSplitViewColumnWidth(min: 160, ideal: 190, max: 260)
        } detail: {
            NavigationStack(path: $days) {
                screen.navigationDestination(for: Day.self) { DayScreen(day: $0) }
            }
            .safeAreaInset(edge: .top, spacing: 0) { ProblemNotice() }
            .overlay(alignment: .bottom) { ToastView() }
            .background(Theme.paper)
        }
        .onChange(of: place) { days = [] }
        .toolbar {
            ToolbarItem {
                Button("Tải lại", systemImage: "arrow.clockwise") { Task { await paper.load() } }
                    .disabled(paper.isLoading)
                    .help("Lấy số báo mới nhất từ Google Drive")
            }
        }
    }

    private func badge(_ place: Place) -> Int {
        switch place {
        case .later: paper.contents.editions.saved(paper.reader.reading).count
        case .taste: paper.guesses.count
        default: 0
        }
    }

    @ViewBuilder private var screen: some View {
        switch place ?? .today {
        case .today: TodayScreen(showWeek: { place = .week })
        case .week: WeekScreen()
        case .later: LaterScreen()
        case .taste: TasteScreen()
        case .sources: SourcesScreen()
        case .usage: UsageScreen()
        }
    }
}

/// What went wrong with Drive, and the way out. The copy on this Mac stays readable.
private struct ProblemNotice: View {
    @Environment(Paper.self) private var paper

    var body: some View {
        if let problem = paper.problem {
            Notice(text: text(problem)) {
                if problem == .signedOut {
                    Button("Đăng nhập lại") { Task { await paper.signIn() } }
                } else {
                    Button("Thử lại") { Task { await paper.retry() } }
                }
            }
            .padding(12)
        }
    }

    private func text(_ problem: LibraryError) -> String {
        let cause =
            switch problem {
            case .signedOut: "Cần đăng nhập lại Google."
            case .offline: "Không có mạng, đang xem bản đã lưu trên máy."
            case .unreadable: "File trên Drive thuộc bản mới hơn. Hãy cập nhật app."
            case .failed: "Google Drive đang có lỗi."
            }
        return paper.waiting.isEmpty ? cause : cause + " Thay đổi mới sẽ được lưu sau."
    }
}
