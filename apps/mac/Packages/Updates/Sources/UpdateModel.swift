import Domain
import Foundation
import Observation

public enum UpdateState: Equatable, Sendable {
    case idle
    case checking
    case upToDate
    /// Newest first.
    case available([Release])
    case failed
}

/// Looks for newer builds: when asked, and every 12 hours in the background.
@MainActor
@Observable
public final class UpdateModel {
    public static let installCommand = "git pull && scripts/install-app.sh"
    static let interval: Duration = .seconds(12 * 60 * 60)
    static let retryInterval: Duration = .seconds(60 * 60)
    static let announcedKey = "announcedBuild"

    public let version: String
    public let code: Int
    public private(set) var state = UpdateState.idle

    private let feed: any ReleaseFeed
    private let defaults: UserDefaults

    public init(version: String, code: Int, feed: any ReleaseFeed, defaults: UserDefaults = .standard) {
        self.version = version
        self.code = code
        self.feed = feed
        self.defaults = defaults
    }

    public func check() async {
        guard state != .checking else { return }
        state = .checking
        do {
            state = try await latestState()
        } catch {
            state = .failed
        }
    }

    /// Checks now and then every 12 hours, calling `announce` once per new build.
    public func watch(
        sleep: (Duration) async throws -> Void = { try await Task.sleep(for: $0) },
        announce: () -> Void
    ) async {
        while !Task.isCancelled {
            let succeeded = await checkQuietly(announce: announce)
            do { try await sleep(succeeded ? Self.interval : Self.retryInterval) } catch { return }
        }
    }

    /// A failure keeps what the window already showed.
    private func checkQuietly(announce: () -> Void) async -> Bool {
        guard state != .checking else { return true }
        guard let found = try? await latestState() else { return false }
        state = found
        if case .available(let releases) = found, let newest = releases.first,
            newest.code != defaults.integer(forKey: Self.announcedKey)
        {
            defaults.set(newest.code, forKey: Self.announcedKey)
            announce()
        }
        return true
    }

    private func latestState() async throws -> UpdateState {
        let newer = Release.newer(than: code, in: try await feed.releases())
        return newer.isEmpty ? .upToDate : .available(newer)
    }
}
