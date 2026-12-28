import { Observable } from '../model/observable.ts'
import {
  type Session,
  type SignInFailure,
  SignInError,
  type SignInState,
} from '../model/session.ts'

/** Only the files this app made; no profile and no email address. */
const scope = 'https://www.googleapis.com/auth/drive.file'
/** Asked for again this long before it ends, so no request starts with a dying token. */
const marginMillis = 60_000
const scriptTimeoutMillis = 20_000

type OAuth2 = typeof google.accounts.oauth2

/**
 * Google sign-in in the browser. There is no refresh token there: an access token lasts an hour,
 * lives in memory only, and the next one takes a click.
 */
export class GoogleSignIn extends Observable<SignInState> implements Session {
  private readonly clientId: string | undefined
  private readonly now: () => number
  private client: google.accounts.oauth2.TokenClient | undefined
  private access: { token: string; endsAt: number } | undefined
  private waiting: { resolve: () => void; reject: (error: SignInError) => void } | undefined

  constructor(clientId: string | undefined, now: () => number = Date.now) {
    const id = clientId?.trim()
    const isSet = id !== undefined && id !== '' && id !== 'temp'
    super(isSet ? 'loading' : 'notConfigured')
    this.clientId = isSet ? id : undefined
    this.now = now
  }

  /** Waits for Google's script, which index.html loads. */
  async start(): Promise<void> {
    if (this.clientId === undefined || this.client) return
    try {
      const oauth2 = await loadedOAuth2()
      this.client = oauth2.initTokenClient({
        client_id: this.clientId,
        scope,
        // Consent only the first time; after that the popup closes by itself.
        prompt: '',
        callback: (response) => this.receive(oauth2, response),
        error_callback: ({ type }) =>
          this.settle(type === 'popup_closed' ? 'cancelled' : 'popupBlocked'),
      })
      this.set('signedOut')
    } catch {
      this.set('unavailable')
    }
  }

  /** Call it straight from a click, or the browser blocks the popup. */
  signIn(): Promise<void> {
    if (!this.client) return Promise.reject(new SignInError('failed'))
    this.settle('cancelled')
    const result = new Promise<void>((resolve, reject) => {
      this.waiting = { resolve, reject }
    })
    this.client.requestAccessToken()
    return result
  }

  signOut(): void {
    if (this.access) window.google?.accounts?.oauth2?.revoke(this.access.token)
    this.access = undefined
    this.set('signedOut')
  }

  async accessToken(): Promise<string> {
    if (this.access && this.access.endsAt > this.now() + marginMillis) return this.access.token
    this.expire()
    throw new SignInError('expired')
  }

  /** Google refused the token, or its hour is over. */
  expire(): void {
    if (!this.access) return
    this.access = undefined
    this.set('expired')
  }

  private receive(oauth2: OAuth2, response: google.accounts.oauth2.TokenResponse): void {
    if (response.error || !response.access_token) {
      this.settle(response.error === 'access_denied' ? 'cancelled' : 'failed')
    } else if (!oauth2.hasGrantedAllScopes(response, scope)) {
      // The consent screen lets people untick Drive.
      this.settle('driveNotGranted')
    } else {
      const endsAt = this.now() + Number(response.expires_in) * 1000
      this.access = { token: response.access_token, endsAt }
      this.set('signedIn')
      this.settle()
    }
  }

  private settle(failure?: SignInFailure): void {
    const waiting = this.waiting
    this.waiting = undefined
    if (failure) waiting?.reject(new SignInError(failure))
    else waiting?.resolve()
  }
}

async function loadedOAuth2(): Promise<OAuth2> {
  const giveUpAt = Date.now() + scriptTimeoutMillis
  while (Date.now() < giveUpAt) {
    const oauth2 = window.google?.accounts?.oauth2
    if (oauth2) return oauth2
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error('Google sign-in did not load')
}
