import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  // Only the page itself: no test talks to Google or to a paper.
  await page.route(/^https:/, (route) => route.abort())
})

test('every screen opens, fits the width, and breaks no security rule', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (/Content Security Policy/i.test(message.text())) errors.push(message.text())
  })
  await page.goto('?demo')
  for (const name of ['7 ngày qua', 'Đọc sau', /^Gu của tôi/, 'Nguồn tin', 'Token', 'Hôm nay']) {
    await page.getByRole('navigation').getByRole('link', { name }).click()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(overflow, `${name} is wider than the screen`).toBeLessThanOrEqual(0)
  }
  expect(errors).toEqual([])
})

test('a story can be put aside and read later', async ({ page }) => {
  await page.goto('?demo')
  const title = await page.getByRole('heading', { level: 2 }).first().innerText()
  await page.getByRole('button', { name: 'Đọc sau' }).first().click()
  await page.getByRole('navigation').getByRole('link', { name: 'Đọc sau' }).click()
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(page.getByRole('article')).toContainText(title)
})

test('without an account it shows only the sign-in page', async ({ page }) => {
  await page.goto('')
  await expect(page.getByText(/chỉ xem được file do Daybreak tạo/)).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(0)
})
