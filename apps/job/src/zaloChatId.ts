import { findChatId, ZaloError } from '@daybreak/notify-zalo'
import { required } from './config.ts'
import { saveToEnvFile } from './envFile.ts'

// npm run zalo:chat-id    run this, then write to the bot
const botToken = required(process.env, 'ZALO_BOT_TOKEN')
console.log('Write anything to the bot in Zalo now. Waiting 30 seconds...')
const chatId = await findChatId(botToken).catch((error: unknown) => {
  if (!(error instanceof ZaloError)) throw error
  console.error(error.message)
  return undefined
})
if (chatId === undefined) {
  console.error('No message arrived. Run this again and write to the bot while it waits.')
  process.exitCode = 1
} else {
  saveToEnvFile('ZALO_CHAT_ID', chatId)
  console.log('Saved ZALO_CHAT_ID to .env.local')
}
