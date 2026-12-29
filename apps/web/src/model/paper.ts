import type { JobState } from '@daybreak/application'
import {
  type Day,
  dayOf,
  defaultSettings,
  type Edition,
  markItem,
  type ReadingChange,
  type ReadingMark,
  type Source,
  startOfDay,
  type Suggestion,
  type Taste,
  type TasteLink,
  type UsageRecord,
} from '@daybreak/domain'
import type { Change, Library } from './library.ts'
import { Observable } from './observable.ts'
import { SyncedValue } from './syncedValue.ts'

export type Problem = 'signedOut' | 'offline' | 'unreadable' | 'failed'

/** Everything the screens show, as of one moment. */
export interface PaperView {
  readonly status: 'empty' | 'loading' | 'ready'
  readonly today: Day
  readonly problem: Problem | undefined
  readonly hasUnsaved: boolean
  readonly editions: readonly Edition[]
  /** Days whose file this build cannot read. */
  readonly unreadable: readonly Day[]
  readonly state: JobState
  readonly usage: readonly UsageRecord[]
  readonly sources: readonly Source[]
  readonly taste: Taste
  readonly reading: readonly ReadingMark[]
  readonly inbox: readonly TasteLink[]
  /** What the job made of the links in the inbox. */
  readonly suggestions: readonly Suggestion[]
}

const staleMillis = 10 * 60_000
/** The morning job starts at about 6; there is nothing to look for before. */
const comesOutAfterMillis = 6 * 60 * 60_000

/** Loads the paper, and carries the reader's changes back to where it is stored. */
export class Paper extends Observable<PaperView> {
  private readonly library: Library
  private readonly problemOf: (error: unknown) => Problem
  private readonly now: () => Date
  private readonly sources: SyncedValue<readonly Source[]>
  private readonly taste: SyncedValue<Taste>
  private readonly reading: SyncedValue<readonly ReadingMark[]>
  private readonly inbox: SyncedValue<readonly TasteLink[]>
  private loadedAt = 0

  constructor(
    library: Library,
    problemOf: (error: unknown) => Problem,
    now: () => Date = () => new Date(),
  ) {
    super({
      status: 'empty',
      today: dayOf(now()),
      problem: undefined,
      hasUnsaved: false,
      editions: [],
      unreadable: [],
      state: {},
      usage: [],
      ...defaultSettings,
      reading: [],
      inbox: [],
      suggestions: [],
    })
    this.library = library
    this.problemOf = problemOf
    this.now = now
    const refresh = () => this.show({})
    this.sources = new SyncedValue(library.sources, defaultSettings.sources, refresh)
    this.taste = new SyncedValue(library.taste, defaultSettings.taste, refresh)
    this.reading = new SyncedValue<readonly ReadingMark[]>(library.reading, [], refresh)
    this.inbox = new SyncedValue<readonly TasteLink[]>(library.inbox, [], refresh)
  }

  async load(): Promise<void> {
    if (this.get().status === 'loading') return
    const before = this.get().status
    this.show({ status: 'loading', problem: undefined })
    try {
      const [{ editions, unreadable }, state, usage, suggestions] = await Promise.all([
        this.library.editions.loadAll(),
        this.library.state.load(),
        this.library.usage.load(),
        this.library.suggestions.load(),
        ...this.synced.map((value) => value.load()),
      ])
      this.loadedAt = this.now().getTime()
      this.show({ status: 'ready', editions, unreadable, state, usage, suggestions })
      if (this.get().hasUnsaved) await this.save()
    } catch (error) {
      this.show({ status: before, problem: this.problemOf(error) })
    }
  }

  /** For when the reader comes back to a page left open. */
  async reloadIfStale(): Promise<void> {
    if (this.get().status !== 'ready') return
    if (this.now().getTime() - this.loadedAt > staleMillis) await this.load()
  }

  /** For a page left open: looks for today's paper until it is there. */
  async loadIfDue(): Promise<void> {
    const now = this.now()
    const today = dayOf(now)
    const isOut = now.getTime() - startOfDay(today).getTime() >= comesOutAfterMillis
    if (isOut && !this.get().editions.some(({ day }) => day === today)) await this.load()
  }

  mark(change: ReadingChange): Promise<void> {
    return this.edit(this.reading, (marks) => markItem(marks, change, dayOf(this.now())))
  }

  changeSources(change: Change<readonly Source[]>): Promise<void> {
    return this.edit(this.sources, change)
  }

  changeTaste(change: Change<Taste>): Promise<void> {
    return this.edit(this.taste, change)
  }

  changeInbox(change: Change<readonly TasteLink[]>): Promise<void> {
    return this.edit(this.inbox, change)
  }

  /** Tries again to save what an earlier attempt could not. */
  save(): Promise<void> {
    return this.report(Promise.all(this.synced.map((value) => value.save())))
  }

  private get synced() {
    return [this.sources, this.taste, this.reading, this.inbox]
  }

  private edit<Value>(synced: SyncedValue<Value>, change: Change<Value>): Promise<void> {
    return this.report(synced.edit(change))
  }

  private async report(saving: Promise<unknown>): Promise<void> {
    try {
      await saving
      this.show({ problem: undefined })
    } catch (error) {
      this.show({ problem: this.problemOf(error) })
    }
  }

  private show(change: Partial<PaperView>): void {
    this.set({
      ...this.get(),
      ...change,
      today: dayOf(this.now()),
      hasUnsaved: this.synced.some((value) => value.hasUnsaved),
      sources: this.sources.value,
      taste: this.taste.value,
      reading: this.reading.value,
      inbox: this.inbox.value,
    })
  }
}
