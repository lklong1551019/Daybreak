import Domain
import Foundation
import Testing

@Suite("Release")
struct ReleaseTests {
    /// The file the release script writes, at the root of the repository.
    static let published = URL(filePath: #filePath)
        .deletingLastPathComponent().appending(path: "../../../../../releases.json").standardized

    @Test func readsThePublishedFile() throws {
        _ = try Release.decode(Data(contentsOf: Self.published))
    }

    @Test func readsARelease() throws {
        let json = #"""
            {"releases": [{"version": "27.01.01", "code": 27010101, "date": "2027-01-04",
            "new": ["Pictures"], "fixed": [], "improved": []}]}
            """#
        let expected = Release(version: "27.01.01", code: 27_010_101, date: "2027-01-04", new: ["Pictures"])
        #expect(try Release.decode(Data(json.utf8)) == [expected])
    }

    @Test func refusesAHugeFile() {
        #expect(throws: URLError.self) {
            try Release.decode(Data(count: Release.maximumFeedBytes + 1))
        }
    }

    @Test func newerComparesBuildsNotVersions() {
        let codes = [27_010_101, 27_010_103, 26_120_101]
        let releases = codes.map { Release(version: "27.01.01", code: $0) }
        #expect(Release.newer(than: 27_010_101, in: releases).map(\.code) == [27_010_103])
        #expect(Release.newer(than: 0, in: releases).map(\.code) == [27_010_103, 27_010_101, 26_120_101])
    }
}
