import type { EditionStore, JobState, JobStateStore, SettingsStore } from '@daybreak/application'
import {
  decodeJobState,
  decodeSources,
  decodeTaste,
  encodeEdition,
  encodeJobState,
} from '@daybreak/contracts'
import { type Day, defaultSettings, type Edition, isDay, type Settings } from '@daybreak/domain'
import type { DriveClient } from './driveClient.ts'

export class DriveEditions implements EditionStore {
  private readonly drive: DriveClient
  constructor(drive: DriveClient) {
    this.drive = drive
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
      readFile(this.drive, 'sources', decodeSources),
      readFile(this.drive, 'taste', decodeTaste),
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
    return (await readFile(this.drive, 'job-state', decodeJobState)) ?? {}
  }

  save(state: JobState): Promise<void> {
    return this.drive.write('job-state.json', { role: 'job-state' }, encodeJobState(state))
  }
}

async function readFile<Value>(
  drive: DriveClient,
  role: string,
  decode: (text: string) => Value,
): Promise<Value | undefined> {
  const [file] = await drive.find({ role })
  return file && decode(await drive.read(file.id))
}
