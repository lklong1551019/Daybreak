import CryptoKit
import Domain
import Foundation

/// The app's Google client, of type iOS: it has no secret, and PKCE protects the sign-in instead.
public struct GoogleClient: Sendable {
    private static let suffix = ".apps.googleusercontent.com"

    let id: String

    /// Nil when the build has no client: the value is empty or still `temp`.
    public init?(id: String) {
        guard id.hasSuffix(Self.suffix), id.count > Self.suffix.count else { return nil }
        self.id = id
    }

    /// The client id backwards, which Google accepts as an address to return to.
    var redirectScheme: String { "com.googleusercontent.apps." + id.dropLast(Self.suffix.count) }
    var redirectAddress: String { "\(redirectScheme):/oauth2redirect" }
}

/// One sign-in attempt. The verifier leaves this Mac only in the exchange, so a stolen code is
/// useless without it (RFC 7636).
struct SignInAttempt: Sendable {
    let verifier = Self.random(bytes: 32)
    let state = Self.random(bytes: 16)

    var challenge: String { Data(SHA256.hash(data: Data(verifier.utf8))).base64URL }

    private static func random(bytes: Int) -> String {
        var generator = SystemRandomNumberGenerator()
        return Data((0..<bytes).map { _ in UInt8.random(in: .min ... .max, using: &generator) }).base64URL
    }
}

/// The requests of Google's sign-in, apart from the network so tests can read them.
struct OAuthFlow: Sendable {
    /// Only files Daybreak made, and no profile or email.
    static let scope = "https://www.googleapis.com/auth/drive.file"

    let client: GoogleClient

    func signInPage(_ attempt: SignInAttempt) -> URL {
        URL(string: "https://accounts.google.com/o/oauth2/v2/auth")!.appending(queryItems: [
            URLQueryItem(name: "client_id", value: client.id),
            URLQueryItem(name: "redirect_uri", value: client.redirectAddress),
            URLQueryItem(name: "response_type", value: "code"),
            URLQueryItem(name: "scope", value: Self.scope),
            URLQueryItem(name: "code_challenge", value: attempt.challenge),
            URLQueryItem(name: "code_challenge_method", value: "S256"),
            URLQueryItem(name: "state", value: attempt.state),
            URLQueryItem(name: "access_type", value: "offline"),
            URLQueryItem(name: "prompt", value: "consent"),
        ])
    }

    /// The code Google sent back. Another `state` means somebody else opened the address.
    func code(from address: URL, _ attempt: SignInAttempt) throws(SignInError) -> String {
        let items = URLComponents(url: address, resolvingAgainstBaseURL: false)?.queryItems ?? []
        let value = { (name: String) in items.first { $0.name == name }?.value }
        guard address.scheme == client.redirectScheme, value("state") == attempt.state else { throw .failed }
        if value("error") == "access_denied" { throw .cancelled }
        guard let code = value("code"), !code.isEmpty else { throw .failed }
        return code
    }

    func exchange(_ code: String, _ attempt: SignInAttempt) -> URLRequest {
        form(
            "token",
            [
                "grant_type": "authorization_code",
                "code": code,
                "code_verifier": attempt.verifier,
                "client_id": client.id,
                "redirect_uri": client.redirectAddress,
            ]
        )
    }

    func refresh(_ refreshToken: String) -> URLRequest {
        form("token", ["grant_type": "refresh_token", "refresh_token": refreshToken, "client_id": client.id])
    }

    func revoke(_ refreshToken: String) -> URLRequest {
        form("revoke", ["token": refreshToken])
    }

    private func form(_ path: String, _ fields: KeyValuePairs<String, String>) -> URLRequest {
        var request = URLRequest(url: URL(string: "https://oauth2.googleapis.com/\(path)")!)
        request.httpMethod = "POST"
        request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        request.httpBody = Data(fields.map { "\($0)=\(Self.escape($1))" }.joined(separator: "&").utf8)
        return request
    }

    private static func escape(_ value: String) -> String {
        let allowed = CharacterSet(charactersIn: "-._~").union(.alphanumerics)
        return value.addingPercentEncoding(withAllowedCharacters: allowed) ?? ""
    }
}

struct TokenAnswer: Decodable, Sendable {
    let accessToken: String
    let expiresIn: Int
    /// Only in the answer to a sign-in.
    let refreshToken: String?
    /// What the reader agreed to; they can untick Drive on Google's page.
    let scope: String?

    enum CodingKeys: String, CodingKey {
        case accessToken = "access_token"
        case expiresIn = "expires_in"
        case refreshToken = "refresh_token"
        case scope
    }
}

struct TokenRefusal: Decodable {
    let error: String
}

extension Data {
    var base64URL: String {
        base64EncodedString()
            .replacing("+", with: "-")
            .replacing("/", with: "_")
            .replacing("=", with: "")
    }
}
