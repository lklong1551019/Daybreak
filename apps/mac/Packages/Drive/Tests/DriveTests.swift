import Domain
import Foundation
import Testing

@testable import Drive

private let client = GoogleClient(id: "1-abc.apps.googleusercontent.com")!
private let today = Day("2026-12-28")!

private func makeAuth(
    _ google: FakeGoogle,
    token: String? = "refresh",
    page: FakeSignInPage = FakeSignInPage(),
    client: GoogleClient? = client
) -> (auth: GoogleAuth, store: MemoryTokenStore) {
    let store = MemoryTokenStore(token)
    let auth = GoogleAuth(client: client, store: store, page: page, transport: google.transport, now: { today.start })
    return (auth, store)
}

private func library(_ google: FakeGoogle) -> DriveLibrary {
    DriveLibrary(auth: makeAuth(google).auth, transport: google.transport)
}

struct GoogleAuthTests {
    @Test func signsInAndKeepsTheSignIn() async throws {
        let google = FakeGoogle()
        let (auth, store) = makeAuth(google, token: nil)
        #expect(await !auth.isSignedIn())
        try await auth.signIn()
        #expect(store.load() == "refresh")
        #expect(try await auth.accessToken() == "access")
        #expect(google.requests == ["token"])
    }

    @Test func refusesAnAnswerItDidNotAskFor() async {
        let (auth, store) = makeAuth(FakeGoogle(), token: nil, page: FakeSignInPage(state: "other"))
        await #expect(throws: SignInError.failed) { try await auth.signIn() }
        #expect(store.load() == nil)
    }

    @Test func refusesASignInWithoutDrive() async {
        let google = FakeGoogle()
        google.state.withLock {
            $0.tokenAnswer.1 = #"{"access_token":"a","expires_in":1,"refresh_token":"r","scope":"openid"}"#
        }
        let (auth, store) = makeAuth(google, token: nil)
        await #expect(throws: SignInError.failed) { try await auth.signIn() }
        #expect(store.load() == nil)
    }

    @Test func aBuildWithoutAClientSaysSo() async {
        let (auth, _) = makeAuth(FakeGoogle(), client: nil)
        #expect(await !auth.isSignedIn())
        await #expect(throws: SignInError.notConfigured) { try await auth.signIn() }
        #expect(GoogleClient(id: "temp") == nil && GoogleClient(id: "") == nil)
    }

    @Test func requestsAtTheSameTimeShareOneRefresh() async throws {
        let google = FakeGoogle()
        let auth = makeAuth(google).auth
        async let first = auth.accessToken()
        async let second = auth.accessToken()
        _ = try await (first, second)
        #expect(google.requests == ["token"])
    }

    @Test(arguments: [("invalid_grant", true), ("invalid_client", false)])
    func onlyARevokedSignInIsForgotten(reason: String, isForgotten: Bool) async {
        let google = FakeGoogle()
        google.state.withLock { $0.tokenAnswer = (400, #"{"error":"\#(reason)"}"#) }
        let (auth, store) = makeAuth(google)
        await #expect(throws: isForgotten ? LibraryError.signedOut : .failed) { try await auth.accessToken() }
        #expect((store.load() == nil) == isForgotten)
    }

    @Test func signingOutTellsGoogle() async {
        let google = FakeGoogle()
        let (auth, store) = makeAuth(google)
        await auth.signOut()
        #expect(store.load() == nil)
        #expect(google.requests == ["revoke"])
    }

    @Test func theSignInPageCarriesNoSecret() {
        let attempt = SignInAttempt()
        let page = OAuthFlow(client: client).signInPage(attempt).absoluteString
        #expect(page.contains(attempt.challenge) && !page.contains(attempt.verifier))
        #expect(client.redirectScheme == "com.googleusercontent.apps.1-abc")
    }
}

struct DriveLibraryTests {
    @Test func loadsEverythingWithOneList() async throws {
        let google = FakeGoogle()
        google.add("folder", "")
        google.add("edition", day: "2026-12-28", String(decoding: try fixture("edition"), as: UTF8.self))
        google.add("edition", day: "2026-12-27", #"{"version": 2}"#)
        for (role, name) in [("reading", "reading"), ("usage", "usage"), ("job-state", "job-state")] {
            google.add(role, String(decoding: try fixture(name), as: UTF8.self))
        }
        let contents = try await library(google).load()
        #expect(contents.editions.map(\.day) == [today])
        #expect(contents.unreadable == [today.adding(-1)])
        #expect(contents.reader.reading.count == 2)
        #expect(contents.reader.sources == Source.defaults)
        #expect(contents.usage.count == 1 && contents.state.digestDay == today)
        #expect(google.requests.filter { $0 == "GET files" }.count == 1)
    }

    @Test func changesWhatIsInDriveNotWhatItHeld() async throws {
        let google = FakeGoogle()
        google.add("reading", #"{"version":1,"marks":[{"day":"2026-12-28","id":"web","read":true,"later":false}]}"#)
        let change = ReaderChange.reading(ReadingChange(day: today, id: "mac", later: true, madeOn: today))
        let saved = try await library(google).save([change], over: ReaderData())
        #expect(saved.reading.map(\.id) == ["web", "mac"])
        #expect(saved.sources == Source.defaults)
        let stored = try FileFormat.decode(ReadingFile.self, from: Data(google.text("reading")!.utf8))
        #expect(stored.marks == saved.reading)
        #expect(google.text("sources") == nil)
    }

    @Test func createsAFileTheFirstTime() async throws {
        let google = FakeGoogle()
        let change = ReaderChange.taste(.addWord("Rust", to: .dislikes))
        _ = try await library(google).save([change], over: ReaderData())
        #expect(google.text("folder") != nil)
        let taste = try FileFormat.decode(Taste.self, from: Data(google.text("taste")!.utf8))
        #expect(taste.dislikes == ["Rust"] && taste.likes == Taste.defaults.likes)
    }

    @Test func neverWritesOverAFileItCannotRead() async {
        let google = FakeGoogle()
        google.add("taste", #"{"version": 2}"#)
        await #expect(throws: LibraryError.unreadable) {
            try await library(google).save([.taste(.addWord("Rust", to: .likes))], over: ReaderData())
        }
        #expect(google.text("taste") == #"{"version": 2}"#)
    }

    @Test func triesAgainWhenGoogleIsBusy() async throws {
        let google = FakeGoogle()
        google.state.withLock { $0.statuses = [503, 429] }
        _ = try await library(google).load()
        #expect(google.requests.filter { $0 == "GET files" }.count == 3)
    }

    @Test func replacesATokenGoogleNoLongerTakes() async throws {
        let google = FakeGoogle()
        google.state.withLock { $0.statuses = [401] }
        _ = try await library(google).load()
        #expect(google.requests == ["token", "GET files", "token", "GET files"])
    }

    @Test func saysWhenThereIsNoNetwork() async {
        let google = FakeGoogle()
        google.state.withLock { $0.isOffline = true }
        await #expect(throws: LibraryError.offline) { try await library(google).load() }
    }
}

struct FileSnapshotStoreTests {
    @Test func survivesARestartAndCanBeCleared() async throws {
        let folder = URL.temporaryDirectory.appending(path: UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: folder) }
        var contents = Contents()
        contents.editions = [try FileFormat.decode(Edition.self, from: fixture("edition"))]
        let change = ReadingChange(day: today, id: "a", read: true, madeOn: today)
        let snapshot = Snapshot(contents: contents, waiting: [.reading(change), .taste(.learn(["AI"], want: .less))])
        await FileSnapshotStore(folder: folder).save(snapshot)
        let store = FileSnapshotStore(folder: folder)
        #expect(await store.load() == snapshot)
        await store.clear()
        #expect(await store.load() == nil)
    }
}
