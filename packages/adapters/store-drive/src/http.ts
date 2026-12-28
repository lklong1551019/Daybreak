const attempts = 3
const timeoutMillis = 30_000

export type Fetch = typeof globalThis.fetch
export type Sleep = (millis: number) => Promise<void>

const wait: Sleep = (millis) => new Promise((resolve) => setTimeout(resolve, millis))

/** Sends a request, retrying rate limits, server errors, and lost connections. */
export async function send(
  fetch: Fetch,
  url: string,
  init: RequestInit,
  sleep: Sleep = wait,
): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const last = attempt === attempts
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMillis) })
      if (last || !(await isTransient(response))) return response
    } catch (error) {
      if (last) throw error
    }
    await sleep(500 * 2 ** (attempt - 1))
  }
}

async function isTransient(response: Response): Promise<boolean> {
  if (response.status === 429 || response.status >= 500) return true
  // Drive reports its rate limits as 403, with the reason in the body.
  return response.status === 403 && /rateLimitExceeded/i.test(await response.clone().text())
}
