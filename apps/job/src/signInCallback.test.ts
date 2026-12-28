import { expect, test } from 'vitest'
import { listenForCode } from './signInCallback.ts'

test('hands over the code, then stops listening', async () => {
  const { redirectUri, code } = await listenForCode('temp')
  const page = await fetch(`${redirectUri}/?state=temp&code=abc`)
  expect(await page.text()).toContain('Done')
  expect(await code).toBe('abc')
  await expect(fetch(redirectUri)).rejects.toThrow()
})

test('ignores other requests and a wrong state', async () => {
  const { redirectUri, code } = await listenForCode('temp')
  expect((await fetch(`${redirectUri}/favicon.ico`)).status).toBe(404)
  expect((await fetch(`${redirectUri}/?state=other&code=bad`)).status).toBe(404)
  await fetch(`${redirectUri}/?state=temp&code=good`)
  expect(await code).toBe('good')
})

test('a cancelled sign-in is an error', async () => {
  const { redirectUri, code } = await listenForCode('temp')
  const cancelled = expect(code).rejects.toThrow('cancelled')
  await fetch(`${redirectUri}/?state=temp&error=access_denied`)
  await cancelled
})
