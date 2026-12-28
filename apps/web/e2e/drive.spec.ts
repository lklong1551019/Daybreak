import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { FakeDrive } from '../../../packages/adapters/store-drive/src/testing/fakeDrive.ts'

const edition = readFileSync(
  new URL('../../../packages/contracts/fixtures/edition.json', import.meta.url),
  'utf8',
)
const googleScript = `window.google = { accounts: { oauth2: {
  initTokenClient: ({ callback }) => ({
    requestAccessToken: () => callback({ access_token: 'temp', expires_in: 3600 }),
  }),
  hasGrantedAllScopes: () => true,
  revoke: () => {},
} } }`

test('signs in, reads the edition from Drive, and saves what the reader does', async ({ page }) => {
  const drive = new FakeDrive()
  drive.files.set('edition', {
    name: 'edition.json',
    appProperties: {
      daybreakSpace: 'main',
      daybreakRole: 'edition',
      daybreakDay: '2026-12-28',
    },
    content: edition,
  })
  const errors: string[] = []
  page.on('console', (message) => {
    if (/Content Security Policy/i.test(message.text())) errors.push(message.text())
  })
  await page.route(/^https:/, (route) => route.abort())
  await page.route('https://accounts.google.com/gsi/client', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: googleScript }),
  )
  await page.route('https://www.googleapis.com/**', async (route) => {
    const request = route.request()
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Allow-Methods': '*',
    }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    const response = await drive.fetch(request.url(), {
      method: request.method(),
      headers: { 'Content-Type': request.headers()['content-type'] ?? '' },
      body: request.postData(),
    })
    return route.fulfill({
      status: response.status,
      headers: cors,
      body: await response.text(),
    })
  })

  await page.goto('')
  await page.getByRole('button', { name: 'Đăng nhập bằng Google' }).click()
  await expect(page.getByRole('heading', { name: 'Quốc hội bàn dự án luật' })).toBeVisible()
  await page.getByRole('button', { name: 'Đọc sau' }).first().click()
  await expect.poll(() => drive.names()).toContain('reading.json')
  const saved = [...drive.files.values()].find(({ name }) => name === 'reading.json')
  expect(JSON.parse(saved!.content).version).toBe(1)
  expect(errors).toEqual([])
})
