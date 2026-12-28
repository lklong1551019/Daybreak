import type { JobState } from '@daybreak/application'
import type { Day, Edition, ReadingMark, Source, Taste, UsageRecord } from '@daybreak/domain'

interface Readable<Value> {
  load(): Promise<Value>
}

/** A value other devices change too: a change is applied to what is stored, not to a copy. */
export interface Editable<Value> extends Readable<Value> {
  update(change: Change<Value>): Promise<Value>
}

/** Runs more than once, so it must give the same result each time. */
export type Change<Value> = (current: Value) => Value

/** Everything the reader can see or change, wherever it is stored. */
export interface Library {
  readonly editions: { loadAll(): Promise<{ editions: Edition[]; unreadable: Day[] }> }
  readonly state: Readable<JobState>
  readonly usage: Readable<readonly UsageRecord[]>
  readonly sources: Editable<readonly Source[]>
  readonly taste: Editable<Taste>
  readonly reading: Editable<readonly ReadingMark[]>
}
