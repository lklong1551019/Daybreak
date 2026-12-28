import type { FeedReader } from '@daybreak/application'
import { addDays, dayOf, defaultSettings, startOfDay } from '@daybreak/domain'
import { HackerNewsReader } from '@daybreak/feeds-hn'
import { RssReader } from '@daybreak/feeds-rss'
import { ClaudeCode } from '@daybreak/llm-claude'
import { ZaloMessenger } from '@daybreak/notify-zalo'
import { DriveClient, DriveEditions, GoogleAuth } from '@daybreak/store-drive'
import { googleCredentials, required, zaloConfig } from './config.ts'

// npm run probe -- feeds claude drive zalo
// Checks each outside service from wherever this runs. `zalo` sends one real message.
const today = dayOf(new Date())

const probes: Record<string, () => Promise<string>> = {
  async feeds() {
    const readers: FeedReader[] = [new RssReader(), new HackerNewsReader()]
    const window = { start: startOfDay(addDays(today, -1)), end: startOfDay(today) }
    const results = await Promise.all(
      defaultSettings.sources.map(async (source) => {
        const reader = readers.find(({ kind }) => kind === source.kind)!
        const { articles, problems } = await reader.read(source, window)
        if (articles.length === 0) throw new Error(problems.join('; ') || `${source.name}: empty`)
        return [`${source.name}: ${articles.length}`, ...problems]
      }),
    )
    return results.flat().join(', ')
  },

  async claude() {
    required(process.env, 'CLAUDE_CODE_OAUTH_TOKEN')
    const { usage } = await new ClaudeCode(process.env).ask({
      system: 'You answer with JSON.',
      prompt: 'Set ok to true.',
      schema: {
        type: 'object',
        properties: { ok: { type: 'boolean' } },
        required: ['ok'],
        additionalProperties: false,
      },
    })
    return `${usage.inputTokens} input, ${usage.outputTokens} output tokens`
  },

  async drive() {
    const drive = new DriveClient(new GoogleAuth(googleCredentials(process.env)), 'probe')
    const editions = new DriveEditions(drive)
    await editions.save({
      day: today,
      newsDay: addDays(today, -1),
      createdAt: new Date(),
      items: [],
    })
    if (!(await editions.days()).includes(today)) throw new Error('saved file not found')
    await editions.delete(today)
    if ((await editions.days()).includes(today)) throw new Error('file still there after delete')
    return 'wrote, found, and deleted a test file'
  },

  async zalo() {
    const messenger = new ZaloMessenger(zaloConfig(process.env))
    await messenger.send('Daybreak: tin thử.\nhttps://vnexpress.net/thoi-su')
    return 'sent one message; check that its link opens'
  },
}

const names = process.argv.slice(2)
const unknown = names.filter((name) => !(name in probes))
if (names.length === 0 || unknown.length > 0) {
  console.error(`Pick from: ${Object.keys(probes).join(' ')}`)
  process.exitCode = 2
} else {
  for (const name of names) {
    try {
      console.log(`pass  ${name}: ${await probes[name]!()}`)
    } catch (error) {
      console.error(`FAIL  ${name}: ${error instanceof Error ? error.message : 'unknown error'}`)
      process.exitCode = 1
    }
  }
}
