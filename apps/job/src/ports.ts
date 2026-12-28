import type { MorningPorts } from '@daybreak/application'
import { WebArticleReader } from '@daybreak/articles-web'
import { HackerNewsReader } from '@daybreak/feeds-hn'
import { RssReader } from '@daybreak/feeds-rss'
import { ClaudeCode } from '@daybreak/llm-claude'
import { ZaloMessenger } from '@daybreak/notify-zalo'
import {
  DriveClient,
  DriveEditions,
  driveSettings,
  GoogleAuth,
  jobFiles,
  readerFiles,
} from '@daybreak/store-drive'
import { defaultSettings, type UsageRecord } from '@daybreak/domain'
import { googleCredentials, hasClaude, zaloConfig } from './config.ts'

const shared = {
  clock: { now: () => new Date() },
  readers: [new RssReader(), new HackerNewsReader()],
  articles: new WebArticleReader(),
  log: { info: (text: string) => console.log(text), warn: (text: string) => console.warn(text) },
}

/** The real thing: Claude, Drive, and Zalo. */
export function livePorts(env: NodeJS.ProcessEnv): MorningPorts {
  const drive = new DriveClient(new GoogleAuth(googleCredentials(env)), 'main')
  return {
    ...shared,
    ...jobFiles(drive),
    model: hasClaude(env) ? new ClaudeCode(env) : undefined,
    settings: driveSettings(drive),
    inbox: readerFiles(drive).inbox,
    editions: new DriveEditions(drive),
    messenger: new ZaloMessenger(zaloConfig(env)),
  }
}

/** Real news, but nothing is saved or sent: the digest is printed. */
export function dryRunPorts(env: NodeJS.ProcessEnv, withClaude: boolean): MorningPorts {
  // Uses the account Claude Code is signed in with on this Mac.
  const { CLAUDE_CODE_OAUTH_TOKEN: _, ...signedIn } = env
  let used: readonly UsageRecord[] = []
  return {
    ...shared,
    model: withClaude ? new ClaudeCode(signedIn) : undefined,
    usage: {
      load: async () => used,
      save: async (records) => {
        used = records
        console.log(`tokens: ${JSON.stringify(records.at(-1))}`)
      },
    },
    settings: { load: async () => defaultSettings },
    editions: {
      load: async () => undefined,
      save: async () => {},
      days: async () => [],
      delete: async () => {},
    },
    state: { load: async () => ({}), save: async () => {} },
    inbox: { load: async () => [] },
    suggestions: { load: async () => [], save: async () => {} },
    messenger: {
      messageLimit: 2000,
      send: async (text) => console.log(`\n--- message, ${text.length} characters\n${text}\n---\n`),
    },
  }
}
