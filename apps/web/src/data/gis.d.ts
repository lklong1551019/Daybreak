// The part of Google Identity Services this app uses. Reference:
// https://developers.google.com/identity/oauth2/web/reference/js-reference

declare namespace google.accounts.oauth2 {
  interface TokenResponse {
    access_token: string
    /** Seconds. */
    expires_in: number
    error?: string
  }

  interface TokenClientConfig {
    client_id: string
    scope: string
    prompt?: '' | 'consent'
    callback: (response: TokenResponse) => void
    error_callback?: (error: { type: string }) => void
  }

  interface TokenClient {
    requestAccessToken(): void
  }

  function initTokenClient(config: TokenClientConfig): TokenClient
  function hasGrantedAllScopes(response: TokenResponse, scope: string): boolean
  function revoke(accessToken: string, done?: () => void): void
}

interface Window {
  google?: { accounts?: { oauth2?: typeof google.accounts.oauth2 } }
}
