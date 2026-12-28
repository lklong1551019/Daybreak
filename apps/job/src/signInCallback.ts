import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

export interface SignInCallback {
  readonly redirectUri: string
  readonly code: Promise<string>
}

/** Waits on this Mac for Google to hand the browser back with a code. */
export async function listenForCode(state: string): Promise<SignInCallback> {
  const { promise: code, resolve, reject } = Promise.withResolvers<string>()
  const server = createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url ?? '/', 'http://127.0.0.1')
    if (pathname !== '/' || searchParams.get('state') !== state) {
      response.writeHead(404).end()
      return
    }
    const code = searchParams.get('code')
    // Browsers keep connections open, which would keep this process alive.
    response.setHeader('Connection', 'close')
    response.end(code ? 'Done. You can close this tab.' : 'Sign-in was cancelled.')
    server.close()
    if (code) resolve(code)
    else reject(new Error('sign-in was cancelled'))
  })
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  const { port } = server.address() as AddressInfo
  return { redirectUri: `http://127.0.0.1:${port}`, code }
}
