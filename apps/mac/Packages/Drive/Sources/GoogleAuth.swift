import Domain
import Foundation

/// The reader's Google sign-in. The refresh token sits in the Keychain, the access token (one hour)
/// only in memory. Neither is ever logged.
public actor GoogleAuth: Account {
    /// So that no request starts with a token about to lapse.
    private static let margin: TimeInterval = 60

    private let flow: OAuthFlow?
    private let store: any TokenStore
    private let page: any SignInPage
    private let transport: HTTPTransport
    private let now: @Sendable () -> Date
    private var access: (token: String, expiresAt: Date)?
    /// One refresh at a time; requests made meanwhile wait for the same one.
    private var refreshing: Task<String, any Error>?

    /// Without a client every sign-in answers `notConfigured`.
    public init(client: GoogleClient?, keychainService: String) {
        self.init(
            client: client,
            store: KeychainTokenStore(service: keychainService),
            page: SystemSignInPage(),
            transport: .live,
            now: { Date() }
        )
    }

    init(
        client: GoogleClient?,
        store: any TokenStore,
        page: any SignInPage,
        transport: HTTPTransport,
        now: @escaping @Sendable () -> Date
    ) {
        flow = client.map(OAuthFlow.init)
        self.store = store
        self.page = page
        self.transport = transport
        self.now = now
    }

    public func isSignedIn() -> Bool {
        flow != nil && store.load() != nil
    }

    public func signIn() async throws(SignInError) {
        guard let flow else { throw .notConfigured }
        let attempt = SignInAttempt()
        let address = try await page.open(flow.signInPage(attempt), returningTo: flow.client.redirectScheme)
        let code = try flow.code(from: address, attempt)
        let answer: TokenAnswer
        do {
            answer = try await token(flow.exchange(code, attempt), once: true)
        } catch {
            throw error == .offline ? .offline : .failed
        }
        let scopes = answer.scope?.split(separator: " ") ?? []
        guard let refreshToken = answer.refreshToken, scopes.contains(where: { $0 == OAuthFlow.scope }),
            store.save(refreshToken)
        else { throw .failed }
        keep(answer)
    }

    public func signOut() async {
        let refreshToken = store.load()
        store.delete()
        access = nil
        refreshing?.cancel()
        refreshing = nil
        // This Mac has forgotten the sign-in already, so a failure here changes nothing.
        if let flow, let refreshToken { _ = try? await transport.send(flow.revoke(refreshToken)) }
    }

    func accessToken() async throws(LibraryError) -> String {
        if let access, access.expiresAt > now().addingTimeInterval(Self.margin) { return access.token }
        guard let flow, let refreshToken = store.load() else { throw .signedOut }
        let task = refreshing ?? Task { try await refresh(refreshToken, flow) }
        refreshing = task
        defer { if refreshing == task { refreshing = nil } }
        do {
            return try await task.value
        } catch {
            throw error as? LibraryError ?? .failed
        }
    }

    /// Google no longer takes this token.
    func forget(_ token: String) {
        if access?.token == token { access = nil }
    }

    private func refresh(_ refreshToken: String, _ flow: OAuthFlow) async throws(LibraryError) -> String {
        do throws(LibraryError) {
            let answer = try await token(flow.refresh(refreshToken))
            // Signed out while waiting: the answer belongs to nobody.
            guard store.load() == refreshToken else { throw .signedOut }
            keep(answer)
            return answer.accessToken
        } catch {
            if error == .signedOut, store.load() == refreshToken { store.delete() }
            throw error
        }
    }

    /// Only `invalid_grant` means the sign-in itself is gone; any other refusal keeps it.
    private func token(_ request: URLRequest, once: Bool = false) async throws(LibraryError) -> TokenAnswer {
        let (data, status) = try await transport.send(request, once: once)
        if status == 200, let answer = try? JSONDecoder().decode(TokenAnswer.self, from: data) { return answer }
        let refusal = try? JSONDecoder().decode(TokenRefusal.self, from: data)
        throw refusal?.error == "invalid_grant" ? .signedOut : .failed
    }

    private func keep(_ answer: TokenAnswer) {
        access = (answer.accessToken, now().addingTimeInterval(TimeInterval(answer.expiresIn)))
    }
}
