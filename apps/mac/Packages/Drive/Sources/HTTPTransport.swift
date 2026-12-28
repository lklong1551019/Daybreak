import Domain
import Foundation

/// Sends one request, retrying rate limits, server errors, and lost connections. Tests inject
/// `perform` instead of the network.
struct HTTPTransport: Sendable {
    typealias Perform = @Sendable (URLRequest) async throws -> (Data, URLResponse)

    private static let attempts = 3
    private let perform: Perform
    private let sleep: @Sendable (Duration) async throws -> Void

    init(
        perform: @escaping Perform,
        sleep: @escaping @Sendable (Duration) async throws -> Void = { try await Task.sleep(for: $0) }
    ) {
        self.perform = perform
        self.sleep = sleep
    }

    /// No cookies and nothing on disk: the answers hold the reader's news.
    static let live = {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.timeoutIntervalForRequest = 30
        configuration.httpCookieStorage = nil
        configuration.urlCache = nil
        let session = URLSession(configuration: configuration)
        return HTTPTransport(perform: { try await session.data(for: $0) })
    }()

    /// Any HTTP answer comes back as it is. With `once`, for requests that create something or spend
    /// a code, only a rate limit is retried: after a lost connection the first try may have worked.
    func send(_ request: URLRequest, once: Bool = false) async throws(LibraryError) -> (Data, Int) {
        for attempt in 1... {
            let isLast = attempt == Self.attempts
            do {
                let (data, response) = try await perform(request)
                let status = (response as? HTTPURLResponse)?.statusCode ?? 0
                let canRetry = Self.isRateLimit(status, data) || (!once && status >= 500)
                if isLast || !canRetry { return (data, status) }
            } catch let error as URLError where error.code != .cancelled {
                if isLast || once { throw Self.offlineCodes.contains(error.code) ? .offline : .failed }
            } catch {
                throw .failed
            }
            do {
                try await sleep(.milliseconds(500 << (attempt - 1)))
            } catch {
                throw .failed
            }
        }
        throw .failed
    }

    /// Drive reports its rate limits as 403, with the reason in the body.
    private static func isRateLimit(_ status: Int, _ body: Data) -> Bool {
        status == 429 || (status == 403 && String(decoding: body, as: UTF8.self).contains("ateLimitExceeded"))
    }

    private static let offlineCodes: Set<URLError.Code> = [
        .notConnectedToInternet, .networkConnectionLost, .timedOut, .cannotFindHost, .cannotConnectToHost,
        .dnsLookupFailed, .dataNotAllowed, .internationalRoamingOff,
    ]
}
