// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest'
import { GoogleSignIn } from './googleSignIn.ts'

type Config = google.accounts.oauth2.TokenClientConfig

/** Google's script, answering each request the way a test says. */
function fakeGoogle(answer: (config: Config) => void, isGranted = true) {
  const revoked: string[] = []
  window.google = {
    accounts: {
      oauth2: {
        initTokenClient: (config: Config) => ({ requestAccessToken: () => answer(config) }),
        hasGrantedAllScopes: () => isGranted,
        revoke: (token: string) => void revoked.push(token),
      },
    },
  }
  return revoked
}
const grant = ({ callback }: Config) => callback({ access_token: 'temp', expires_in: 3600 })

afterEach(() => {
  delete window.google
})

async function started(clock = () => 0) {
  const session = new GoogleSignIn('temp.apps.example', clock)
  await session.start()
  return session
}

describe('GoogleSignIn', () => {
  test('needs a real client id', () => {
    for (const id of [undefined, '', 'temp'])
      expect(new GoogleSignIn(id).get()).toBe('notConfigured')
  })

  test('gives a token for its hour, then asks for a new click', async () => {
    let time = 0
    fakeGoogle(grant)
    const session = await started(() => time)
    expect(session.get()).toBe('signedOut')
    await session.signIn()
    expect(session.get()).toBe('signedIn')
    expect(await session.accessToken()).toBe('temp')
    time = 3_590_000
    await expect(session.accessToken()).rejects.toMatchObject({ failure: 'expired' })
    expect(session.get()).toBe('expired')
  })

  test('says why it did not sign in', async () => {
    fakeGoogle(({ error_callback }) => error_callback?.({ type: 'popup_closed' }))
    await expect((await started()).signIn()).rejects.toMatchObject({ failure: 'cancelled' })
    fakeGoogle(({ error_callback }) => error_callback?.({ type: 'popup_failed_to_open' }))
    await expect((await started()).signIn()).rejects.toMatchObject({ failure: 'popupBlocked' })
    fakeGoogle(grant, false)
    await expect((await started()).signIn()).rejects.toMatchObject({ failure: 'driveNotGranted' })
  })

  test('signing out gives the token back to Google', async () => {
    const revoked = fakeGoogle(grant)
    const session = await started()
    await session.signIn()
    session.signOut()
    expect(revoked).toEqual(['temp'])
    expect(session.get()).toBe('signedOut')
  })
})
