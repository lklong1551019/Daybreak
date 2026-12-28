import { expect, test } from 'vitest'
import { paragraphs, WebArticleReader } from './webArticleReader.ts'

const sentence = 'Quốc hội sáng nay thảo luận dự án luật về trí tuệ nhân tạo tại hội trường.'
const page = `<html><body><nav><p>Trang chủ</p></nav><article>
  <p class="lead">${sentence.replace('Quốc', 'Qu&ocirc;́c')}</p><pre>code</pre>
  <P><a href="/x">${sentence}</a> <b>Hết.</b></P></article></body></html>`
const replying = (body: string, init: ResponseInit = {}) =>
  new WebArticleReader(
    async () => new Response(body, { headers: { 'content-type': 'text/html' }, ...init }),
  )

test('keeps the sentences, without tags, menus, or entities', async () => {
  const lines = (await replying(page).read('https://example.com')).normalize('NFC').split('\n')
  expect(lines).toEqual([sentence, `${sentence} Hết.`])
})

test.each([
  ['an error page', replying(page, { status: 403 })],
  ['a file that is not HTML', replying(page, { headers: { 'content-type': 'application/pdf' } })],
  ['no connection', new WebArticleReader(() => Promise.reject(new Error('offline')))],
])('%s gives empty text', async (_name, reader) => {
  expect(await reader.read('https://example.com')).toBe('')
})

test('stops reading a page that never ends', async () => {
  let chunks = 0
  const endless = new ReadableStream<Uint8Array>({
    pull(controller) {
      chunks += 1
      controller.enqueue(new Uint8Array(500_000).fill(32))
    },
  })
  const reader = new WebArticleReader(
    async () => new Response(endless, { headers: { 'content-type': 'text/html' } }),
  )
  expect(await reader.read('https://example.com')).toBe('')
  expect(chunks).toBeLessThan(10)
})

test('stays fast on a page of unclosed tags', () => {
  const began = performance.now()
  paragraphs('<p <'.repeat(200_000))
  expect(performance.now() - began).toBeLessThan(1000)
})
