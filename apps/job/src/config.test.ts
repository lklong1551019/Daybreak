import { expect, test } from 'vitest'
import { hasClaude, MissingSettingError, required, webUrl, zaloConfig } from './config.ts'

test('a missing or blank setting is named', () => {
  expect(() => required({}, 'ZALO_CHAT_ID')).toThrow(new MissingSettingError('ZALO_CHAT_ID'))
  expect(() => required({ ZALO_CHAT_ID: ' ' }, 'ZALO_CHAT_ID')).toThrow(MissingSettingError)
})

test('values are trimmed, as a pasted secret often ends with a newline', () => {
  expect(zaloConfig({ ZALO_BOT_TOKEN: 'temp\n', ZALO_CHAT_ID: ' temp' })).toEqual({
    botToken: 'temp',
    chatId: 'temp',
  })
})

test('the Claude token is optional', () => {
  expect(hasClaude({ CLAUDE_CODE_OAUTH_TOKEN: ' ' })).toBe(false)
  expect(hasClaude({ CLAUDE_CODE_OAUTH_TOKEN: 'temp' })).toBe(true)
})

test('the web address is optional', () => {
  expect(webUrl({})).toBeUndefined()
  expect(webUrl({ WEB_URL: '' })).toBeUndefined()
})
