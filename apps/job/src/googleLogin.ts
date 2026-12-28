import { createHash, randomBytes } from 'node:crypto'
import { required } from './config.ts'
import { saveToEnvFile } from './envFile.ts'
import { listenForCode } from './signInCallback.ts'

// npm run google:login    sign in once; saves GOOGLE_REFRESH_TOKEN to .env.local
const clientId = required(process.env, 'GOOGLE_CLIENT_ID')
const clientSecret = required(process.env, 'GOOGLE_CLIENT_SECRET')
const state = randomBytes(16).toString('base64url')
const verifier = randomBytes(32).toString('base64url')

const { redirectUri, code } = await listenForCode(state)
const query = new URLSearchParams({
  client_id: clientId,
  redirect_uri: redirectUri,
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
saveToEnvFile('GOOGLE_REFRESH_TOKEN', await exchange(await code, redirectUri))
console.log('Saved GOOGLE_REFRESH_TOKEN to .env.local')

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
