import Domain
import Foundation
import Testing

@testable import Drive

/// The examples in `packages/contracts/fixtures`, which the job and the web app are tested against too.
struct FileFormatTests {
    private func expectSame<Body: Codable>(_ name: String, _ type: Body.Type) throws {
        let data = try fixture(name)
        let written = try FileFormat.encode(FileFormat.decode(type, from: data))
        let object = { (data: Data) in try JSONSerialization.jsonObject(with: data) as? NSDictionary }
        #expect(try object(written) == object(data), "\(name)")
    }

    @Test func everyFileIsWrittenBackAsItWasRead() throws {
        try expectSame("default-sources", SourcesFile.self)
        try expectSame("default-taste", Taste.self)
        try expectSame("reading", ReadingFile.self)
        try expectSame("inbox", InboxFile.self)
        try expectSame("suggestions", SuggestionsFile.self)
        try expectSame("usage", UsageFile.self)
        try expectSame("job-state", JobState.self)
    }

    @Test func readsAnEdition() throws {
        let edition = try FileFormat.decode(Edition.self, from: fixture("edition"))
        #expect(edition.day.text == "2026-12-28")
        #expect(edition.items.map(\.topic) == [.politics, .tech])
        #expect(edition.items[0].alsoIn[0].sourceName == "Thanh Niên")
        #expect(edition.items[1].imageUrl == nil)
    }

    @Test func theDefaultsAreTheOnesTheJobUses() throws {
        #expect(try FileFormat.decode(SourcesFile.self, from: fixture("default-sources")).sources == Source.defaults)
        #expect(try FileFormat.decode(Taste.self, from: fixture("default-taste")) == Taste.defaults)
    }

    @Test(arguments: [
        (#""version": 1"#, #""version": 2"#),
        ("https://example.com/kotlin\",\n      \"sourceName", "javascript:alert(1)\",\n      \"sourceName"),
        ("\"2026-12-28\"", "\"2026-02-30\""),
    ])
    func refusesWhatItDoesNotKnow(old: String, new: String) throws {
        let text = String(decoding: try fixture("edition"), as: UTF8.self)
        #expect(text.contains(old))
        #expect(throws: LibraryError.unreadable) {
            try FileFormat.decode(Edition.self, from: Data(text.replacing(old, with: new).utf8))
        }
    }
}
