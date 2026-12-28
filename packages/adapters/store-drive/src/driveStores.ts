import type { EditionStore, SettingsStore } from '@daybreak/application'
import {
  decodeEdition,
  decodeInbox,
  decodeJobState,
  decodeReading,
  decodeSources,
  decodeSuggestions,
  decodeTaste,
  decodeUsage,
  encodeEdition,
  encodeInbox,
  encodeJobState,
  encodeReading,
  encodeSources,
  encodeSuggestions,
  encodeTaste,
  encodeUsage,
  UnreadableFileError,
} from '@daybreak/contracts'
import { type Day, defaultSettings, type Edition, isDay } from '@daybreak/domain'
import type { DriveClient, FileTags } from './driveClient.ts'

export class DriveEditions implements EditionStore {
  private readonly drive: DriveClient
  constructor(drive: DriveClient) {
    this.drive = drive
  }

  load(day: Day): Promise<Edition | undefined> {
    return readFile(this.drive, { role: 'edition', day }, decodeEdition)
  }

  /** Every edition kept, newest first. One this build cannot read is only named. */
  async loadAll(): Promise<{ editions: Edition[]; unreadable: Day[] }> {
    const editions = new Map<Day, Edition>()
    const unreadable = new Set<Day>()
    await Promise.all(
      (await this.drive.find({ role: 'edition' })).map(async ({ id, day = '' }) => {
        try {
          const edition = decodeEdition(await this.drive.read(id))
          editions.set(edition.day, edition)
        } catch (error) {
          if (!(error instanceof UnreadableFileError)) throw error
          unreadable.add(day)
        }
      }),
    )
    return {
      editions: [...editions.values()].sort((a, b) => b.day.localeCompare(a.day)),
      unreadable: [...unreadable].sort(),
    }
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

interface Format<Value> {
  readonly role: string
  readonly decode: (text: string) => Value
  readonly encode: (value: Value) => string
  /** What the file stands for until somebody writes it. */
  readonly initial: Value
}

/** One value in one file, named after its role. */
export class DriveFileStore<Value> {
  private readonly drive: DriveClient
  private readonly format: Format<Value>
  constructor(drive: DriveClient, format: Format<Value>) {
    this.drive = drive
    this.format = format
  }

  async load(): Promise<Value> {
    const { role, decode, initial } = this.format
    return (await readFile(this.drive, { role }, decode)) ?? initial
  }

  save(value: Value): Promise<void> {
    const { role, encode } = this.format
    return this.drive.write(`${role}.json`, { role }, encode(value))
  }

  /** Changes what is in Drive now, not what this device last saw, so two devices can take turns. */
  async update(change: (current: Value) => Value): Promise<Value> {
    const next = change(await this.load())
    await this.save(next)
    return next
  }
}

/** Written by the job, shown by the apps. */
export const jobFiles = (drive: DriveClient) => ({
  state: new DriveFileStore(drive, {
    role: 'job-state',
    decode: decodeJobState,
    encode: encodeJobState,
    initial: {},
  }),
  usage: new DriveFileStore(drive, {
    role: 'usage',
    decode: decodeUsage,
    encode: encodeUsage,
    initial: [],
  }),
  suggestions: new DriveFileStore(drive, {
    role: 'suggestions',
    decode: decodeSuggestions,
    encode: encodeSuggestions,
    initial: [],
  }),
})

/** Written by the apps, read by the job. */
export const readerFiles = (drive: DriveClient) => ({
  sources: new DriveFileStore(drive, {
    role: 'sources',
    decode: decodeSources,
    encode: encodeSources,
    initial: defaultSettings.sources,
  }),
  taste: new DriveFileStore(drive, {
    role: 'taste',
    decode: decodeTaste,
    encode: encodeTaste,
    initial: defaultSettings.taste,
  }),
  reading: new DriveFileStore(drive, {
    role: 'reading',
    decode: decodeReading,
    encode: encodeReading,
    initial: [],
  }),
  inbox: new DriveFileStore(drive, {
    role: 'inbox',
    decode: decodeInbox,
    encode: encodeInbox,
    initial: [],
  }),
})

export function driveSettings(drive: DriveClient): SettingsStore {
  const { sources, taste } = readerFiles(drive)
  return {
    load: async () => {
      const [loadedSources, loadedTaste] = await Promise.all([sources.load(), taste.load()])
      return { sources: loadedSources, taste: loadedTaste }
    },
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
