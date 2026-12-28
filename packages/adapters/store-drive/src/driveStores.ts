import type {
  EditionStore,
  JobState,
  JobStateStore,
  SettingsStore,
  UsageLog,
} from '@daybreak/application'
import {
  decodeEdition,
  decodeJobState,
  decodeSources,
  decodeTaste,
  decodeUsage,
  encodeEdition,
  encodeJobState,
  encodeUsage,
} from '@daybreak/contracts'
import {
  type Day,
  defaultSettings,
  type Edition,
  isDay,
  type Settings,
  type UsageRecord,
} from '@daybreak/domain'
import type { DriveClient, FileTags } from './driveClient.ts'

export class DriveEditions implements EditionStore {
  private readonly drive: DriveClient
  constructor(drive: DriveClient) {
    this.drive = drive
  }

  load(day: Day): Promise<Edition | undefined> {
    return readFile(this.drive, { role: 'edition', day }, decodeEdition)
  }

  save(edition: Edition): Promise<void> {
    const tags = { role: 'edition', day: edition.day }
    return this.drive.write(`edition-${edition.day}.json`, tags, encodeEdition(edition))
  }

  async days(): Promise<Day[]> {
    const files = await this.drive.find({ role: 'edition' })
    // An unreadable day is not an old one: leave such a file alone.
    return files.flatMap(({ day }) => (day !== undefined && isDay(day) ? [day] : []))
  }

  async delete(day: Day): Promise<void> {
    for (const { id } of await this.drive.find({ role: 'edition', day }))
      await this.drive.delete(id)
  }
}

/** Written by the apps; the job only reads it. */
export class DriveSettings implements SettingsStore {
  private readonly drive: DriveClient
  constructor(drive: DriveClient) {
    this.drive = drive
  }

  async load(): Promise<Settings> {
    const [sources, taste] = await Promise.all([
      readFile(this.drive, { role: 'sources' }, decodeSources),
      readFile(this.drive, { role: 'taste' }, decodeTaste),
    ])
    return { sources: sources ?? defaultSettings.sources, taste: taste ?? defaultSettings.taste }
  }
}

export class DriveJobState implements JobStateStore {
  private readonly drive: DriveClient
  constructor(drive: DriveClient) {
    this.drive = drive
  }

  async load(): Promise<JobState> {
    return (await readFile(this.drive, { role: 'job-state' }, decodeJobState)) ?? {}
  }

  save(state: JobState): Promise<void> {
    return this.drive.write('job-state.json', { role: 'job-state' }, encodeJobState(state))
  }
}

export class DriveUsage implements UsageLog {
  private readonly drive: DriveClient
  constructor(drive: DriveClient) {
    this.drive = drive
  }

  async load(): Promise<readonly UsageRecord[]> {
    return (await readFile(this.drive, { role: 'usage' }, decodeUsage)) ?? []
  }

  save(records: readonly UsageRecord[]): Promise<void> {
    return this.drive.write('usage.json', { role: 'usage' }, encodeUsage(records))
  }
}

async function readFile<Value>(
  drive: DriveClient,
  tags: FileTags,
  decode: (text: string) => Value,
): Promise<Value | undefined> {
  const [file] = await drive.find(tags)
  return file && decode(await drive.read(file.id))
}
