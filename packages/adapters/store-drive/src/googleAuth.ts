import { type Fetch, send, type Sleep } from './http.ts'

export interface GoogleCredentials {
  readonly clientId: string
  readonly clientSecret: string
  readonly refreshToken: string
}

/** Trades the refresh token for access tokens and keeps one while it is valid. */
export class GoogleAuth {
  private readonly credentials: GoogleCredentials
  private readonly fetch: Fetch
  private readonly sleep: Sleep | undefined
  private token: Promise<string> | undefined

  constructor(credentials: GoogleCredentials, fetch: Fetch = globalThis.fetch, sleep?: Sleep) {
    this.credentials = credentials
    this.fetch = fetch
    this.sleep = sleep
  }

  /** A job run is far shorter than a token's hour, so one token is enough. */
  accessToken(): Promise<string> {
    this.token ??= this.refresh()
    return this.token
  }

  private async refresh(): Promise<string> {
    const { clientId, clientSecret, refreshToken } = this.credentials
    const body = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    })
    const init = { method: 'POST', body }
    const response = await send(this.fetch, 'https://oauth2.googleapis.com/token', init, this.sleep)
    const reply = (await response.json().catch(() => ({}))) as {
      access_token?: string
      error?: string
    }
    if (!response.ok || !reply.access_token) {
      throw new Error(`Google sign-in failed: ${reply.error ?? response.status}`)
    }
    return reply.access_token
  }
}
