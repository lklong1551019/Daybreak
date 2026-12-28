import type { MorningPorts } from '@daybreak/application'
import { HackerNewsReader } from '@daybreak/feeds-hn'
import { RssReader } from '@daybreak/feeds-rss'
import { ZaloMessenger } from '@daybreak/notify-zalo'
import {
  DriveClient,
  DriveEditions,
  DriveJobState,
  DriveSettings,
  GoogleAuth,
} from '@daybreak/store-drive'
import { defaultSettings } from '@daybreak/domain'
import { googleCredentials, zaloConfig } from './config.ts'

const shared = {
  clock: { now: () => new Date() },
  readers: [new RssReader(), new HackerNewsReader()],
  log: { info: (text: string) => console.log(text), warn: (text: string) => console.warn(text) },
}

/** The real thing: Drive and Zalo. */
export function livePorts(env: NodeJS.ProcessEnv): MorningPorts {
  const drive = new DriveClient(new GoogleAuth(googleCredentials(env)), 'main')
  return {
    ...shared,
    settings: new DriveSettings(drive),
    editions: new DriveEditions(drive),
    state: new DriveJobState(drive),
    messenger: new ZaloMessenger(zaloConfig(env)),
  }
}

/** Real news, but nothing is saved or sent: the digest is printed. */
export function dryRunPorts(): MorningPorts {
  return {
    ...shared,
    settings: { load: async () => defaultSettings },
    editions: { save: async () => {}, days: async () => [], delete: async () => {} },
    state: { load: async () => ({}), save: async () => {} },
    messenger: {
      messageLimit: 2000,
      send: async (text) => console.log(`\n--- message, ${text.length} characters\n${text}\n---\n`),
    },
  }
}
