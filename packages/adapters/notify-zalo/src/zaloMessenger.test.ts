import { MessageRefusedError } from '@daybreak/application'
import { describe, expect, test } from 'vitest'
import { findChatId, ZaloError, ZaloMessenger } from './zaloMessenger.ts'

const config = { botToken: 'temp', chatId: 'chat-1' }
const replying =
  (body: object, status = 200) =>
  async () =>
    Response.json(body, { status })

describe('ZaloMessenger', () => {
  test('posts the text to the chat', async () => {
    const calls: { url: string; body: unknown }[] = []
    const messenger = new ZaloMessenger(config, async (url, init) => {
      calls.push({ url: String(url), body: JSON.parse(String(init?.body)) })
      return Response.json({ ok: true, result: {} })
    })
    await messenger.send('Tin hôm qua')
    expect(calls).toEqual([
      {
        url: 'https://bot-api.zaloplatforms.com/bottemp/sendMessage',
        body: { chat_id: 'chat-1', text: 'Tin hôm qua' },
      },
    ])
  })

  test('refused wording is told apart from other failures, in the body or the status', async () => {
    const refused = [replying({ ok: false, error_code: 423 }), replying({}, 423)]
    for (const fetch of refused) {
      await expect(new ZaloMessenger(config, fetch).send('x')).rejects.toThrow(MessageRefusedError)
    }
    const quota = new ZaloMessenger(config, replying({ ok: false, error_code: 429 }))
    await expect(quota.send('x')).rejects.toThrow(new ZaloError('sendMessage failed with 429'))
  })

  test('never puts the token in an error', async () => {
    const secret = { ...config, botToken: 'do-not-show' }
    const failing = new ZaloMessenger(secret, async (url) => {
      throw new Error(`could not reach ${String(url)}`)
    })
    const error: Error = await failing.send('x').then(
      () => new Error('sent'),
      (reason: Error) => reason,
    )
    expect(`${error.message} ${error.stack} ${String(error.cause)}`).not.toContain('do-not-show')
  })
})

test('findChatId reads one update or a list, and copes with none', async () => {
  const update = { message: { chat: { id: 'abc' } } }
  expect(await findChatId('temp', replying({ ok: true, result: update }))).toBe('abc')
  expect(await findChatId('temp', replying({ ok: true, result: [update] }))).toBe('abc')
  expect(await findChatId('temp', replying({ ok: true, result: [] }))).toBeUndefined()
})
