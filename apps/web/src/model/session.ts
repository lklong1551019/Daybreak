export type SignInState =
  /** This build has no Google client id. */
  | 'notConfigured'
  | 'loading'
  /** Google's script did not load. */
  | 'unavailable'
  | 'signedOut'
  | 'signedIn'
  /** The hour is over. What is on the page stays. */
  | 'expired'

export type SignInFailure = 'cancelled' | 'popupBlocked' | 'driveNotGranted' | 'expired' | 'failed'

export class SignInError extends Error {
  readonly failure: SignInFailure
  constructor(failure: SignInFailure) {
    super(`sign-in: ${failure}`)
    this.name = 'SignInError'
    this.failure = failure
  }
}

export interface Session {
  readonly get: () => SignInState
  readonly subscribe: (listener: () => void) => () => void
  signIn(): Promise<void>
  signOut(): void
  expire(): void
}
