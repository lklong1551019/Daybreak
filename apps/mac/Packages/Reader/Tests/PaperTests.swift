import AppKit
import CoreGraphics
import Domain
import Foundation
import Synchronization
import Testing

@testable import Reader

private let today = Day("2026-12-28")!

@MainActor
struct PaperTests {
    private let library = DemoLibrary(today: today)
    private let snapshots = MemorySnapshotStore()

    private func open(_ account: DemoAccount = DemoAccount(), on day: Day = today) async -> Paper {
        let paper = Paper(account: account, library: library, snapshots: snapshots, now: { day.start })
        await paper.start()
        return paper
    }

    private func firstStory(_ paper: Paper) throws -> Story {
        let edition = try #require(paper.contents.editions.first)
        return Story(day: edition.day, item: try #require(edition.items.first))
    }

    @Test func asksToSignInFirst() async {
        let paper = await open(DemoAccount(signedIn: false))
        #expect(paper.isSignedIn == false && paper.contents.editions.isEmpty)
        await paper.signIn()
        #expect(paper.isSignedIn == true && paper.contents.editions.count == 7)
    }

    @Test(arguments: [(SignInError.cancelled, nil), (.notConfigured, SignInError.notConfigured)])
    func onlyARealSignInErrorIsShown(error: SignInError, shown: SignInError?) async {
        let paper = await open(DemoAccount(failing: error))
        await paper.signIn()
        #expect(paper.signInError == shown && paper.isSignedIn == false)
    }

    @Test func aChangeShowsAtOnceAndReachesDrive() async throws {
        let paper = await open()
        let story = try firstStory(paper)
        paper.setLater(story, true)
        #expect(paper.mark(story).later)
        await paper.save()
        await paper.settle()
        #expect(paper.waiting.isEmpty)
        #expect(await library.contents.reader.reading.map(\.id) == [story.item.id])
    }

    @Test func aChangeCanBeTakenBackFromItsMessage() async throws {
        let paper = await open()
        let story = try firstStory(paper)
        paper.setLater(story, true)
        let first = try #require(paper.toast)
        paper.setLess(story, true)
        paper.dismiss(first)
        #expect(paper.toast != nil, "a newer message stays")
        paper.undo()
        #expect(!paper.wantsLess(story) && paper.mark(story).later && paper.toast == nil)
    }

    @Test(arguments: [
        ("Bitter", ["Regular", "SemiBold", "Bold"]), ("BeVietnamPro", ["Regular", "Medium", "SemiBold"]),
    ])
    func theFontsAreInTheApp(family: String, weights: [String]) throws {
        for weight in weights {
            let name = try #require(Typeface(rawValue: family)).name(try #require(.init(rawValue: weight)))
            #expect(NSFont(name: name, size: 12)?.fontName == name)
        }
    }

    @Test func worksOfflineAcrossARestart() async throws {
        let first = await open()
        await library.fail(.offline)
        let story = try firstStory(first)
        first.setRead(story)
        first.setLess(story, true)
        await first.save()
        await first.settle()
        #expect(first.problem == .offline && first.waiting.count == 2)

        let second = await open()
        #expect(second.contents.editions.count == 7)
        #expect(second.mark(story).read && second.wantsLess(story))

        await library.fail(nil)
        await second.retry()
        await second.settle()
        #expect(second.waiting.isEmpty && second.problem == nil)
        #expect(await library.contents.reader.inbox.contains { $0.url == story.item.url && $0.want == .less })
    }

    @Test func theCopyOnThisMacExpiresToo() async {
        await open().settle()
        await library.fail(.offline)
        let later = await open(on: today.adding(5))
        #expect(later.contents.editions.map(\.day) == [today, today.adding(-1)])
    }

    @Test func signingOutForgetsEverythingHere() async {
        let paper = await open()
        await paper.signOut()
        await paper.settle()
        #expect(paper.isSignedIn == false && paper.contents == Contents())
        #expect(await snapshots.snapshot == nil)
    }

    @Test func aLostSignInKeepsThePaperReadable() async {
        let paper = await open()
        await library.fail(.signedOut)
        await paper.load()
        #expect(paper.problem == .signedOut && paper.contents.editions.count == 7)
        await library.fail(nil)
        await paper.signIn()
        #expect(paper.problem == nil)
    }

    @Test func loadsAgainOnlyWhenStale() async {
        let clock = Mutex(today.start)
        let paper = Paper(
            account: DemoAccount(),
            library: library,
            snapshots: snapshots,
            now: { clock.withLock { $0 } }
        )
        await paper.start()
        await library.fail(.offline)
        await paper.loadIfStale()
        #expect(paper.problem == nil)
        clock.withLock { $0 += 24 * 60 * 60 }
        await paper.loadIfStale()
        #expect(paper.problem == .offline && paper.today == today.adding(1))
    }

    @Test func looksForTodaysPaperOnlyWhileItIsMissing() async {
        let clock = Mutex(today.start.addingTimeInterval(7 * 60 * 60))
        let paper = Paper(
            account: DemoAccount(),
            library: library,
            snapshots: snapshots,
            now: { clock.withLock { $0 } }
        )
        await paper.start()
        await library.fail(.offline)
        await paper.loadIfDue()
        #expect(paper.problem == nil, "today's paper is here")
        clock.withLock { $0 += 22 * 60 * 60 }
        await paper.loadIfDue()
        #expect(paper.problem == nil, "5 am is too early")
        clock.withLock { $0 += 2 * 60 * 60 }
        var waits: [Duration] = []
        await paper.keepLooking { wait in
            waits.append(wait)
            if waits.count == 2 { throw CancellationError() }
        }
        #expect(paper.problem == .offline && waits == [.seconds(600), .seconds(60)])
    }

    @Test func confirmingAGuessTeachesTheTaste() async throws {
        let paper = await open()
        let guess = try #require(paper.guesses.first)
        paper.change(.taste(.learn(["Perfetto"], want: guess.want)))
        paper.change(.inbox(.remove(guess.url)))
        #expect(paper.guesses.isEmpty && paper.reader.taste.likes.contains("Perfetto"))
    }
}

struct FormatTests {
    @Test func writesDaysAndNumbersTheVietnameseWay() {
        // The rest of the wording belongs to macOS.
        #expect(today.long.hasPrefix("Thứ Hai") && today.long.hasSuffix("28 tháng 12, 2026"))
        #expect(today.weekday == "Thứ Hai")
        #expect(today.start.addingTimeInterval(6.05 * 3600).clock == "06:03")
        #expect([950, 18_400, 1_250_000].map(\.asTokens) == ["950", "18K", "1,2M"])
        #expect(0.5.asUsd == "0,50 USD")
    }
}

struct PictureTests {
    @Test func refusesWhatIsNoPicture() throws {
        let picture = try #require(DemoPictures().load(WebAddress("https://example.com/hue/20")!, width: 100))
        #expect(picture.width == 480)
        #expect(PictureLoader.decode(Data("not a picture".utf8), width: 100) == nil)
    }
}
