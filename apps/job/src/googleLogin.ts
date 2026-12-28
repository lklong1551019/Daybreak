import { createHash, randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { required } from './config.ts'
import { saveToEnvFile } from './envFile.ts'

// npm run google:login    sign in once; saves GOOGLE_REFRESH_TOKEN to .env.local
const clientId = required(process.env, 'GOOGLE_CLIENT_ID')
const clientSecret = required(process.env, 'GOOGLE_CLIENT_SECRET')
const state = randomBytes(16).toString('base64url')
const verifier = randomBytes(32).toString('base64url')

const { code, redirectUri } = await signIn()
saveToEnvFile('GOOGLE_REFRESH_TOKEN', await exchange(code, redirectUri))
console.log('Saved GOOGLE_REFRESH_TOKEN to .env.local')

/** Waits on this Mac for Google to hand the browser back with a code. */
function signIn(): Promise<{ code: string; redirectUri: string }> {
  return new Promise((resolve, reject) => {
    const server = createServer((request, response) => {
      const { pathname, searchParams } = new URL(request.url ?? '/', 'http://127.0.0.1')
      if (pathname !== '/' || searchParams.get('state') !== state) {
        response.writeHead(404).end()
        return
      }
      const code = searchParams.get('code')
      response.end(code ? 'Done. You can close this tab.' : 'Sign-in was cancelled.')
      server.close()
      if (code) resolve({ code, redirectUri: redirect() })
      else reject(new Error('sign-in was cancelled'))
    })
    const redirect = () => `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    server.listen(0, '127.0.0.1', () => {
      const query = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirect(),
        response_type: 'code',
        scope: 'https://www.googleapis.com/auth/drive.file',
        access_type: 'offline',
        prompt: 'consent',
        state,
        code_challenge: createHash('sha256').update(verifier).digest('base64url'),
        code_challenge_method: 'S256',
      })
      console.log(
        `Open this address and sign in:\n\nhttps://accounts.google.com/o/oauth2/v2/auth?${query}\n`,
      )
    })
  })
}

async function exchange(code: string, redirectUri: string): Promise<string> {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      code_verifier: verifier,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
    }),
  })
  const reply = (await response.json()) as { refresh_token?: string; error?: string }
  if (!reply.refresh_token) throw new Error(`Google refused: ${reply.error ?? response.status}`)
  return reply.refresh_token
}
