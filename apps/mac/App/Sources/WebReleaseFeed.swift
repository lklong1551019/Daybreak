import Domain
import Foundation

/// `releases.json` as the web app publishes it.
nonisolated struct WebReleaseFeed: ReleaseFeed {
    let host: String

    func releases() async throws -> [Release] {
        guard !host.isEmpty, let url = URL(string: "https://\(host)/releases.json") else {
            throw URLError(.badURL)
        }
        let request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        let (data, response) = try await URLSession(configuration: .ephemeral).data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
        return try Release.decode(data)
    }
}
