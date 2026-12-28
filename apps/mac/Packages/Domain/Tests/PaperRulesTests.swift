import Foundation
import Testing

@testable import Domain

private let today = Day("2026-12-28")!
private func address(_ text: String) -> WebAddress { WebAddress(text)! }

private func item(_ id: String, _ topic: Topic = .tech, summary: String = "") -> Edition.Item {
    Edition.Item(
        id: id,
        title: "Tin \(id)",
        summary: summary,
        url: address("https://example.com/\(id)"),
        sourceName: "Báo Mẫu",
        topic: topic,
        reason: "",
        publishedAt: today.start
    )
}

private func edition(_ day: Day, _ items: [Edition.Item]) -> Edition {
    Edition(day: day, newsDay: day.adding(-1), createdAt: day.start, items: items)
}

struct DayTests {
    @Test func followsTheClockInVietnam() throws {
        let instant = try Date("2026-12-27T17:00:00Z", strategy: .iso8601)
        #expect(Day(containing: instant) == today)
        #expect(Day(containing: instant.addingTimeInterval(-1)).text == "2026-12-27")
        #expect(today.start == instant)
    }

    @Test func countsAcrossYears() {
        #expect(today.adding(4).text == "2027-01-01")
        #expect(today.adding(4).short == "01/01")
    }

    @Test(arguments: ["2026-02-30", "2026-1-1", "hôm nay", "", "2026-12-28T00"])
    func refusesWhatIsNoDay(text: String) {
        #expect(Day(text) == nil)
    }
}

struct WebAddressTests {
    @Test(arguments: ["file:///etc/hosts", "javascript:alert(1)", "example.com", "", "https://"])
    func refusesOtherSchemes(text: String) {
        #expect(WebAddress(text) == nil)
    }

    @Test func knowsWhatIsPublic() {
        #expect(address(" https://example.com/a ").isPublic)
        #expect(!address("https://localhost/a").isPublic)
        #expect(!address("http://example.com").isSecure)
    }
}

struct LayoutTests {
    @Test func leadsWithTheBestThenGroupsByTopic() {
        let layout = edition(today, [item("a"), item("b", .world), item("c", .tech), item("d", .world)]).layout
        #expect(layout.lead?.id == "a")
        #expect(layout.groups.map(\.topic) == [.world, .tech])
        #expect(layout.groups[0].items.map(\.id) == ["b", "d"])
    }

    @Test func readingTakesAtLeastAMinute() {
        #expect(edition(today, []).readingMinutes == 1)
        let long = String(repeating: "chữ, ", count: 498)
        #expect(edition(today, [item("a", summary: long)]).readingMinutes == 3)
    }
}

struct ReadingTests {
    @Test func aChangeKeepsTheOtherMark() {
        let later = ReadingChange(day: today, id: "a", later: true, madeOn: today)
        let read = ReadingChange(day: today, id: "a", read: true, madeOn: today)
        let marks = read.apply(to: later.apply(to: []))
        #expect(marks == [ReadingMark(day: today, id: "a", read: true, later: true)])
        #expect(read.apply(to: marks) == marks)
    }

    @Test func dropsEmptyAndExpiredMarks() {
        let old = ReadingMark(day: today.adding(-7), id: "old", later: true)
        let undo = ReadingChange(day: today, id: "a", later: false, madeOn: today)
        #expect(undo.apply(to: [old, ReadingMark(day: today, id: "a", later: true)]).isEmpty)
    }

    @Test func listsSavedItemsNewestFirst() {
        let editions = [edition(today.adding(-1), [item("a")]), edition(today, [item("a"), item("b")])]
        let marks = [
            ReadingMark(day: today.adding(-1), id: "a", later: true),
            ReadingMark(day: today, id: "a", read: true),
            ReadingMark(day: today, id: "b", later: true),
        ]
        #expect(editions.saved(marks).map(\.item.id) == ["b", "a"])
    }
}

struct SourcesTests {
    private let feed = address("https://www.example.com/rss")

    @Test func switchesASourceAndASection() {
        let off = SourcesChange.setSource(id: "vnexpress", enabled: false).apply(to: Source.defaults)
        #expect(off[0].enabled == false)
        let section = SourcesChange.setSection(sourceID: "vnexpress", id: "the-gioi", enabled: false)
        #expect(section.apply(to: off)[0].sections[1].enabled == false)
        #expect(SourcesChange.setSource(id: "gone", enabled: true).apply(to: off) == off)
    }

    @Test func addsAFeedOnceAndRemovesIt() throws {
        let add = SourcesChange.addFeed(feed, topic: .world)
        let added = add.apply(to: add.apply(to: Source.defaults))
        #expect(added.count == Source.defaults.count + 1)
        let source = try #require(added.last)
        #expect(source.name == "example.com" && source.isAdded)
        #expect(SourcesChange.remove(id: source.id).apply(to: added) == Source.defaults)
    }

    @Test func aKnownFeedIsSwitchedOn() {
        let known = SourcesChange.addFeed(address("https://vnexpress.net/rss/kinh-doanh.rss"), topic: .tech)
        let sources = known.apply(to: Source.defaults)
        #expect(sources.count == Source.defaults.count)
        #expect(sources[0].sections[3].enabled)
    }
}

struct TasteTests {
    @Test func aWordIsListedOnce() {
        let change = TasteChange.addWord("  jetpack   compose ", to: .likes)
        #expect(change.apply(to: .defaults).likes == Taste.defaults.likes)
        #expect(TasteChange.addWord(" ", to: .dislikes).apply(to: .defaults).dislikes.isEmpty)
        #expect(TasteChange.addWord("iPhone", to: .dislikes).apply(to: .defaults).dislikes == ["iPhone"])
        #expect(TasteChange.removeWord("AI", from: .likes).apply(to: .defaults).likes.contains("AI") == false)
    }

    @Test func aLearnedPhraseIsInOneListAtATime() {
        var taste = Taste.defaults
        (taste.likes, taste.dislikes) = (["Kotlin", "AI"], ["Rust"])
        let less = TasteChange.learn(["kotlin", "iPhone"], want: .less).apply(to: taste)
        #expect(less.likes == ["AI"])
        #expect(less.dislikes == ["Rust", "kotlin", "iPhone"])
        let more = TasteChange.learn(["Rust"], want: .more).apply(to: taste)
        #expect(more.likes == ["Kotlin", "AI", "Rust"] && more.dislikes.isEmpty)
    }
}

struct InboxTests {
    private let more = TasteLink(url: address("https://example.com/a"), want: .more)
    private var less: TasteLink { TasteLink(url: more.url, want: .less) }

    @Test func aLinkIsListedOnceWithTheLatestWish() {
        #expect(InboxChange.add(less).apply(to: InboxChange.add(more).apply(to: [])) == [less])
        #expect(InboxChange.remove(more.url).apply(to: [less]).isEmpty)
    }

    @Test func aLinkWaitsForAGuessAboutThatWish() {
        let guess = Suggestion(url: more.url, want: .more, title: "A", phrases: ["Kotlin"])
        #expect([more].waiting(for: []) == [more])
        #expect([more].open([guess]) == [guess])
        #expect([less].waiting(for: [guess]) == [less])
        #expect([TasteLink]().open([guess]).isEmpty)
    }
}

struct UsageTests {
    @Test func aQuietDayIsZero() {
        let record = UsageRecord(
            day: today,
            step: "rank",
            requests: 1,
            inputTokens: 10,
            outputTokens: 5,
            estimatedCostUsd: 0.5
        )
        let days = [record, record].daily(last: 3, endingOn: today)
        #expect(days.map(\.day.short) == ["26/12", "27/12", "28/12"])
        #expect(days.map(\.usage.tokens) == [0, 0, 30])
    }
}
