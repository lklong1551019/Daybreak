import AppKit
import AuthenticationServices
import Domain
import Synchronization

/// Shows Google's page and returns the address it goes back to.
protocol SignInPage: Sendable {
    func open(_ page: URL, returningTo scheme: String) async throws(SignInError) -> URL
}

/// The system sign-in window. It runs in the browser, so the app never sees the password.
struct SystemSignInPage: SignInPage {
    func open(_ page: URL, returningTo scheme: String) async throws(SignInError) -> URL {
        try await Presenter().open(page, returningTo: scheme).get()
    }
}

@MainActor
private final class Presenter: NSObject, ASWebAuthenticationPresentationContextProviding {
    private var session: ASWebAuthenticationSession?

    nonisolated override init() {}

    func open(_ page: URL, returningTo scheme: String) async -> Result<URL, SignInError> {
        await withCheckedContinuation { continuation in
            // The documentation leaves open whether a session that cannot start also calls back, and
            // a continuation may be resumed only once.
            let waiting = Mutex<CheckedContinuation<Result<URL, SignInError>, Never>?>(continuation)
            let finish: @Sendable (Result<URL, SignInError>) -> Void = { result in
                waiting.withLock { $0.take() }?.resume(returning: result)
            }
            let session = ASWebAuthenticationSession(url: page, callback: .customScheme(scheme)) {
                // Called on a background queue, so it must not inherit the main actor.
                @Sendable address, error in
                if let address { return finish(.success(address)) }
                let isCancelled = (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin
                finish(.failure(isCancelled ? .cancelled : .failed))
            }
            session.presentationContextProvider = self
            self.session = session
            if !session.start() { finish(.failure(.failed)) }
        }
    }

    nonisolated func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        MainActor.assumeIsolated { NSApplication.shared.keyWindow ?? ASPresentationAnchor() }
    }
}
