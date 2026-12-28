import Domain
import Foundation
import Synchronization

@testable import Drive

/// Enough of Google's sign-in and Drive to run the module against, without a network.
final class FakeGoogle: Sendable {
    struct File {
        let id: String
        let properties: [String: String]
        var text: String
    }

    struct State {
        var files: [File] = []
        var requests: [String] = []
        var isOffline = false
        /// Answers given before the real ones.
        var statuses: [Int] = []
        var tokenAnswer: (Int, String) = (
            200,
            #"{"access_token":"access","expires_in":3600,"refresh_token":"refresh","scope":"\#(OAuthFlow.scope)"}"#
        )
    }

    let state = Mutex(State())

    var transport: HTTPTransport {
        HTTPTransport(perform: { try self.answer($0) }, sleep: { _ in })
    }

    func add(_ role: String, day: String? = nil, _ text: String) {
        state.withLock { state in
            var properties = ["daybreakSpace": "main", "daybreakRole": role]
            properties["daybreakDay"] = day
            state.files.append(File(id: "\(role)-\(state.files.count)", properties: properties, text: text))
        }
    }

    func text(_ role: String) -> String? {
        state.withLock { $0.files.first { $0.properties["daybreakRole"] == role }?.text }
    }

    var requests: [String] { state.withLock { $0.requests } }

    private func answer(_ request: URLRequest) throws -> (Data, URLResponse) {
        try state.withLock { state in
            if state.isOffline { throw URLError(.notConnectedToInternet) }
            let (status, text) = respond(request, &state)
            let response = HTTPURLResponse(url: request.url!, statusCode: status, httpVersion: nil, headerFields: nil)!
            return (Data(text.utf8), response)
        }
    }

    private func respond(_ request: URLRequest, _ state: inout State) -> (Int, String) {
        let url = request.url!
        let method = request.httpMethod ?? "GET"
        if url.host() == "oauth2.googleapis.com" {
            state.requests.append(url.lastPathComponent)
            return url.lastPathComponent == "token" ? state.tokenAnswer : (200, "")
        }
        let id = url.lastPathComponent
        state.requests.append("\(method) \(id)")
        if !state.statuses.isEmpty { return (state.statuses.removeFirst(), "") }
        let body = String(decoding: request.httpBody ?? Data(), as: UTF8.self)
        if id == "files" { return method == "GET" ? list(url, state) : create(body, &state) }
        guard let index = state.files.firstIndex(where: { $0.id == id }) else { return (404, "") }
        if method == "PATCH" { state.files[index].text = body }
        return (200, state.files[index].text)
    }

    private func list(_ url: URL, _ state: State) -> (Int, String) {
        let query = URLComponents(url: url, resolvingAgainstBaseURL: false)!.queryItems!.first { $0.name == "q" }!
            .value!
        let wanted = query.matches(of: /key='(.+?)' and value='(.*?)'/).map { (String($0.1), String($0.2)) }
        let files = state.files.filter { file in wanted.allSatisfy { file.properties[$0.0] == $0.1 } }
        let page = ["files": files.map { ["id": $0.id, "appProperties": $0.properties] as [String: Any] }]
        return (200, String(decoding: try! JSONSerialization.data(withJSONObject: page), as: UTF8.self))
    }

    private func create(_ body: String, _ state: inout State) -> (Int, String) {
        let parts = body.components(separatedBy: "\r\n\r\n").dropFirst()
            .map { $0.components(separatedBy: "\r\n--")[0] }
        let json = parts.first ?? body
        let details = try! JSONSerialization.jsonObject(with: Data(json.utf8)) as! [String: Any]
        let id = "new-\(state.files.count)"
        let properties = details["appProperties"] as! [String: String]
        state.files.append(File(id: id, properties: properties, text: parts.last ?? ""))
        return (200, #"{"id":"\#(id)"}"#)
    }
}

final class MemoryTokenStore: TokenStore {
    private let token: Mutex<String?>
    init(_ token: String?) { self.token = Mutex(token) }
    func load() -> String? { token.withLock { $0 } }
    func save(_ token: String) -> Bool {
        self.token.withLock { $0 = token }
        return true
    }
    func delete() { token.withLock { $0 = nil } }
}

/// Goes back to the app the way Google does, or fails.
struct FakeSignInPage: SignInPage {
    var error: SignInError?
    var state: String?

    func open(_ page: URL, returningTo scheme: String) async throws(SignInError) -> URL {
        if let error { throw error }
        let items = URLComponents(url: page, resolvingAgainstBaseURL: false)!.queryItems!
        let sent = items.first { $0.name == "state" }!.value!
        return URL(string: "\(scheme):/oauth2redirect?code=code&state=\(state ?? sent)")!
    }
}

func fixture(_ name: String) throws -> Data {
    let root = (0..<6).reduce(URL(filePath: #filePath)) { url, _ in url.deletingLastPathComponent() }
    return try Data(contentsOf: root.appending(path: "packages/contracts/fixtures/\(name).json"))
}
