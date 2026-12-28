import Domain
import Foundation

/// Small JSON files in the "Daybreak" folder of the reader's Drive, found by hidden tags, never by
/// name. The tags and the folder are the same as in `packages/adapters/store-drive`.
struct DriveClient: Sendable {
    /// `day` is set on editions only.
    struct Tags: Hashable, Sendable {
        let role: String
        var day: String?
    }

    struct File: Sendable {
        let id: String
        let tags: Tags
    }

    /// Tests and probes use another space, so they never meet the real files.
    private static let space = "main"
    private static let files = URL(string: "https://www.googleapis.com/drive/v3/files")!
    private static let uploads = URL(string: "https://www.googleapis.com/upload/drive/v3/files")!

    let auth: GoogleAuth
    let transport: HTTPTransport

    /// Every file, or those with one role; oldest first.
    func list(role: String? = nil) async throws(LibraryError) -> [File] {
        var wanted = ["daybreakSpace": Self.space]
        wanted["daybreakRole"] = role
        let tags = wanted.sorted { $0.key < $1.key }
            .map { "appProperties has { key='\($0.key)' and value='\($0.value)' }" }
        var found: [File] = []
        var pageToken: String?
        repeat {
            var query = [
                URLQueryItem(
                    name: "q",
                    value: (tags + ["'me' in owners", "trashed = false"]).joined(separator: " and ")
                ),
                URLQueryItem(name: "orderBy", value: "createdTime"),
                URLQueryItem(name: "pageSize", value: "100"),
                URLQueryItem(name: "fields", value: "nextPageToken,files(id,appProperties)"),
            ]
            if let pageToken { query.append(URLQueryItem(name: "pageToken", value: pageToken)) }
            let page: Page = try await answer(URLRequest(url: Self.files.appending(queryItems: query)))
            found += page.files.map { file in
                let properties = file.appProperties ?? [:]
                return File(
                    id: file.id,
                    tags: Tags(role: properties["daybreakRole"] ?? "", day: properties["daybreakDay"])
                )
            }
            pageToken = page.nextPageToken
        } while pageToken != nil
        return found
    }

    /// Nil when the file is gone, as an old edition can be between the list and the read.
    func read(_ id: String) async throws(LibraryError) -> Data? {
        let address = Self.files.appending(path: id).appending(queryItems: [URLQueryItem(name: "alt", value: "media")])
        let (data, status) = try await send(URLRequest(url: address))
        if status == 404 { return nil }
        try Self.check(status)
        return data
    }

    func update(_ id: String, _ json: Data) async throws(LibraryError) {
        var request = URLRequest(url: Self.upload("media", path: id))
        request.httpMethod = "PATCH"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = json
        try Self.check(try await send(request).status)
    }

    func create(_ name: String, role: String, _ json: Data) async throws(LibraryError) {
        let details = Details(name: name, mimeType: "application/json", parents: [try await folder()], role: role)
        let boundary = "daybreak-\(UUID().uuidString)"
        var body = Data()
        for part in [try Self.encode(details), json] {
            body += Data("--\(boundary)\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n".utf8)
            body += part + Data("\r\n".utf8)
        }
        body += Data("--\(boundary)--".utf8)
        var request = URLRequest(url: Self.upload("multipart"))
        request.httpMethod = "POST"
        request.setValue("multipart/related; boundary=\(boundary)", forHTTPHeaderField: "Content-Type")
        request.httpBody = body
        try Self.check(try await send(request, once: true).status)
    }

    private func folder() async throws(LibraryError) -> String {
        if let existing = try await list(role: "folder").first { return existing.id }
        var request = URLRequest(url: Self.files.appending(queryItems: [URLQueryItem(name: "fields", value: "id")]))
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let type = "application/vnd.google-apps.folder"
        request.httpBody = try Self.encode(Details(name: "Daybreak", mimeType: type, parents: nil, role: "folder"))
        let created: Page.File = try await answer(request, once: true)
        return created.id
    }

    private func answer<Answer: Decodable>(
        _ request: URLRequest,
        once: Bool = false
    ) async throws(LibraryError) -> Answer {
        let (data, status) = try await send(request, once: once)
        try Self.check(status)
        guard let answer = try? JSONDecoder().decode(Answer.self, from: data) else { throw .failed }
        return answer
    }

    /// A token Google no longer takes is replaced once.
    private func send(
        _ request: URLRequest,
        once: Bool = false
    ) async throws(LibraryError) -> (data: Data, status: Int) {
        var request = request
        for _ in 1...2 {
            let token = try await auth.accessToken()
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
            let (data, status) = try await transport.send(request, once: once)
            guard status == 401 else { return (data, status) }
            await auth.forget(token)
        }
        throw .signedOut
    }

    private static func check(_ status: Int) throws(LibraryError) {
        guard (200..<300).contains(status) else { throw .failed }
    }

    private static func upload(_ type: String, path: String? = nil) -> URL {
        (path.map { uploads.appending(path: $0) } ?? uploads)
            .appending(queryItems: [URLQueryItem(name: "uploadType", value: type)])
    }

    private static func encode(_ details: Details) throws(LibraryError) -> Data {
        do { return try JSONEncoder().encode(details) } catch { throw .failed }
    }

    private struct Page: Decodable {
        struct File: Decodable {
            let id: String
            let appProperties: [String: String]?
        }
        let files: [File]
        let nextPageToken: String?
    }

    private struct Details: Encodable {
        let name: String
        let mimeType: String
        let parents: [String]?
        let appProperties: [String: String]

        init(name: String, mimeType: String, parents: [String]?, role: String) {
            self.name = name
            self.mimeType = mimeType
            self.parents = parents
            appProperties = ["daybreakSpace": DriveClient.space, "daybreakRole": role]
        }
    }
}
