import Domain
import Foundation
import Observation

/// Loads the paper, keeps a copy for reading offline, and carries the reader's changes to Drive.
/// A change shows at once and waits on this Mac until it is saved, also after a restart.
@MainActor
@Observable
public final class Paper {
    private static let staleAfter: TimeInterval = 10 * 60
    /// The morning job starts at about 6; there is nothing to look for before.
    private static let comesOutAfter: TimeInterval = 6 * 60 * 60

    /// Nil until `start` has looked.
    public private(set) var isSignedIn: Bool?
    public private(set) var isLoading = false
    private(set) var isSigningIn = false
    private(set) var signInError: SignInError?
    private(set) var problem: LibraryError?
    private(set) var today: Day
    private(set) var contents = Contents()
    /// The reader's files with the waiting changes on top.
    private(set) var reader = ReaderData()
    private(set) var waiting: [ReaderChange] = []
    /// What the reader just did, while it can be taken back.
    private(set) var toast: Toast?

    private let account: any Account
    private let library: any Library
    private let snapshots: any SnapshotStore
    private let now: @Sendable () -> Date
    @ObservationIgnored private var loadedAt = Date.distantPast
    @ObservationIgnored private var isSaving = false
    @ObservationIgnored private var saveCount = 0
    /// Rises when the reader signs out: answers to earlier requests are then nobody's.
    @ObservationIgnored private var visit = 0
    @ObservationIgnored private var keeping: Task<Void, Never>?

    public init(
        account: any Account,
        library: any Library,
        snapshots: any SnapshotStore,
        now: @escaping @Sendable () -> Date = { Date() }
    ) {
        self.account = account
        self.library = library
        self.snapshots = snapshots
        self.now = now
        today = Day(containing: now())
    }

    public func start() async {
        guard isSignedIn == nil else { return }
        let hasAccount = await account.isSignedIn()
        if hasAccount { await restore() }
        isSignedIn = hasAccount
        if hasAccount { await load() }
    }

    func signIn() async {
        guard !isSigningIn else { return }
        isSigningIn = true
        defer { isSigningIn = false }
        signInError = nil
        do throws(SignInError) {
            try await account.signIn()
        } catch {
            signInError = error == .cancelled ? nil : error
            return
        }
        if isSignedIn != true { await restore() }
        isSignedIn = true
        await load()
    }

    /// Forgets everything on this Mac. The files stay in Drive.
    public func signOut() async {
        visit += 1
        isSignedIn = false
        contents = Contents()
        waiting = []
        reader = ReaderData()
        problem = nil
        toast = nil
        loadedAt = .distantPast
        keep { await $0.clear() }
        await account.signOut()
    }

    public func load() async {
        guard !isLoading, isSignedIn == true else { return }
        isLoading = true
        defer { isLoading = false }
        let (visit, saves) = (self.visit, saveCount)
        today = Day(containing: now())
        do throws(LibraryError) {
            var fresh = try await library.load()
            guard visit == self.visit else { return }
            // A save made meanwhile knows better than what was read before it.
            if isSaving || saves != saveCount { fresh.reader = contents.reader }
            contents = fresh
            loadedAt = now()
            problem = nil
            refresh()
        } catch {
            if visit == self.visit { problem = error }
            return
        }
        await save()
    }

    /// For when the reader comes back to an app left open.
    public func loadIfStale() async {
        if now().timeIntervalSince(loadedAt) > Self.staleAfter { await load() }
    }

    /// For an app left open: looks for today's paper until it is there. Sooner after a failure, as when
    /// the Mac wakes before its network does.
    func keepLooking(sleep: (Duration) async throws -> Void = { try await Task.sleep(for: $0) }) async {
        while true {
            do { try await sleep(problem == nil ? .seconds(600) : .seconds(60)) } catch { return }
            await loadIfDue()
        }
    }

    func loadIfDue() async {
        let today = Day(containing: now())
        let isOut = now().timeIntervalSince(today.start) >= Self.comesOutAfter
        if isOut, !contents.editions.contains(where: { $0.day == today }) { await load() }
    }

    func change(_ change: ReaderChange) {
        waiting.append(change)
        refresh()
        Task { await save() }
    }

    /// Loads or saves again, whichever failed.
    func retry() async {
        if loadedAt == .distantPast || waiting.isEmpty { await load() } else { await save() }
    }

    /// One save at a time; changes made meanwhile go together in the next one.
    func save() async {
        guard !isSaving else { return }
        isSaving = true
        defer { isSaving = false }
        let visit = visit
        while !waiting.isEmpty {
            let batch = waiting
            do throws(LibraryError) {
                let saved = try await library.save(batch, over: contents.reader)
                guard visit == self.visit else { return }
                contents.reader = saved
                waiting.removeFirst(batch.count)
                saveCount += 1
                problem = nil
                refresh()
            } catch {
                if visit == self.visit { problem = error }
                return
            }
        }
    }

    private func restore() async {
        guard var snapshot = await snapshots.load() else { return }
        let oldestKept = Edition.oldestKept(on: today)
        snapshot.contents.editions.removeAll { $0.day < oldestKept }
        contents = snapshot.contents
        waiting = snapshot.waiting
        refresh()
    }

    private func refresh() {
        reader = contents.reader.applying(waiting)
        let snapshot = Snapshot(contents: contents, waiting: waiting)
        keep { await $0.save(snapshot) }
    }

    /// One write after another, so an older copy never lands last.
    private func keep(_ write: @escaping @Sendable (any SnapshotStore) async -> Void) {
        let (last, snapshots) = (keeping, snapshots)
        keeping = Task {
            await last?.value
            await write(snapshots)
        }
    }

    /// For tests: until the copy on this Mac is up to date.
    func settle() async {
        while isSaving { await Task.yield() }
        await keeping?.value
    }
}

// What the reader does to a story.
extension Paper {
    func mark(_ story: Story) -> ReadingMark {
        reader.reading.mark(day: story.day, id: story.item.id) ?? ReadingMark(day: story.day, id: story.item.id)
    }

    func setRead(_ story: Story) {
        guard !mark(story).read else { return }
        change(.reading(ReadingChange(day: story.day, id: story.item.id, read: true, madeOn: today)))
    }

    func setLater(_ story: Story, _ later: Bool) {
        let mark = { (later: Bool) in
            ReaderChange.reading(ReadingChange(day: story.day, id: story.item.id, later: later, madeOn: self.today))
        }
        change(mark(later))
        toast = Toast(text: later ? "Đã lưu vào Đọc sau" : "Đã bỏ khỏi Đọc sau", undo: mark(!later))
    }

    func wantsLess(_ story: Story) -> Bool {
        reader.inbox.contains { $0.url == story.item.url && $0.want == .less }
    }

    /// Leaves the story for the morning run to learn from, like a pasted link.
    func setLess(_ story: Story, _ less: Bool) {
        let url = story.item.url
        let (add, remove) = (
            ReaderChange.inbox(.add(TasteLink(url: url, want: .less, title: story.item.title))),
            ReaderChange.inbox(.remove(url))
        )
        change(less ? add : remove)
        toast = Toast(
            text: less ? "Từ sáng mai sẽ bớt tin kiểu này" : "Giữ tin kiểu này như cũ",
            undo: less ? remove : add
        )
    }

    func undo() {
        guard let toast else { return }
        change(toast.undo)
        self.toast = nil
    }

    /// A newer message stays.
    func dismiss(_ old: Toast) {
        if toast?.id == old.id { toast = nil }
    }

    var guesses: [Suggestion] { reader.inbox.open(contents.suggestions) }
}

/// A message about a change, and the change that takes it back.
struct Toast: Identifiable {
    let id = UUID()
    let text: String
    let undo: ReaderChange
}

/// One item and the edition it is in.
struct Story: Hashable, Identifiable {
    let day: Day
    let item: Edition.Item
    var id: String { "\(day.text) \(item.id)" }
}
