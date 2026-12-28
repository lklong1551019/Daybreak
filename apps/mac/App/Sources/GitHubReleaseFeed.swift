import Domain
import Foundation

/// `releases.json` on the main branch. It changes only when a release is pushed.
nonisolated struct GitHubReleaseFeed: ReleaseFeed {
    private static let file = URL(
        string: "https://raw.githubusercontent.com/lklong1551019/Daybreak/main/releases.json"
    )!

    func releases() async throws -> [Release] {
        let request = URLRequest(url: Self.file, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        let (data, response) = try await URLSession(configuration: .ephemeral).data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
        return try Release.decode(data)
    }
}
