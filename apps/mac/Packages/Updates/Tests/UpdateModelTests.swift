import Domain
import Foundation
import Testing

@testable import Updates

private actor FakeFeed: ReleaseFeed {
    private var result: Result<[Release], URLError>
    init(_ result: Result<[Release], URLError>) { self.result = result }
    func set(_ result: Result<[Release], URLError>) { self.result = result }
    func releases() throws -> [Release] { try result.get() }
}

@MainActor
@Suite("UpdateModel")
struct UpdateModelTests {
    private let newer = Release(version: "27.01.01", code: 27_010_101)
    private let defaults = UserDefaults(suiteName: "UpdateModelTests.\(UUID().uuidString)")!

    private func model(_ feed: FakeFeed) -> UpdateModel {
        UpdateModel(version: "26.12.01", code: 26_120_101, feed: feed, defaults: defaults)
    }

    @Test func showsWhatTheFeedSays() async {
        let feed = FakeFeed(.success([newer]))
        let model = model(feed)
        await model.check()
        #expect(model.state == .available([newer]))
        await feed.set(.success([]))
        await model.check()
        #expect(model.state == .upToDate)
        await feed.set(.failure(URLError(.notConnectedToInternet)))
        await model.check()
        #expect(model.state == .failed)
    }

    @Test func announcesEachBuildOnce() async {
        let model = model(FakeFeed(.success([newer])))
        var announced = 0
        var waits: [Duration] = []
        await model.watch(sleep: { try stop(after: 3, &waits, $0) }, announce: { announced += 1 })
        #expect(announced == 1)
        #expect(waits.first == UpdateModel.interval)
    }

    @Test func retriesSoonerAndKeepsTheStateAfterAFailure() async {
        let feed = FakeFeed(.success([newer]))
        let model = model(feed)
        await model.check()
        await feed.set(.failure(URLError(.timedOut)))
        var waits: [Duration] = []
        await model.watch(sleep: { try stop(after: 1, &waits, $0) }, announce: {})
        #expect(waits == [UpdateModel.retryInterval])
        #expect(model.state == .available([newer]))
    }

    private func stop(after count: Int, _ waits: inout [Duration], _ wait: Duration) throws {
        waits.append(wait)
        if waits.count == count { throw CancellationError() }
    }
}
