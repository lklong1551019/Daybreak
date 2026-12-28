import { findChatId } from '@daybreak/notify-zalo'
import { required } from './config.ts'
import { saveToEnvFile } from './envFile.ts'

// npm run zalo:chat-id    write to the bot first, then run this
const chatId = await findChatId(required(process.env, 'ZALO_BOT_TOKEN'))
if (chatId === undefined) {
  console.error('No message yet. Write anything to the bot in Zalo, then run this again.')
  process.exitCode = 1
} else {
  saveToEnvFile('ZALO_CHAT_ID', chatId)
  console.log('Saved ZALO_CHAT_ID to .env.local')
}
