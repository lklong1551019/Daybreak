import type { Change, Editable } from './library.ts'

/** Shows a change at once and saves it in the background. A failed save keeps it for later. */
export class SyncedValue<Value> {
  private readonly store: Editable<Value>
  private readonly onChange: () => void
  private stored: Value
  private waiting: Change<Value>[] = []
  private saving: Promise<void> | undefined
  private saveCount = 0

  constructor(store: Editable<Value>, initial: Value, onChange: () => void) {
    this.store = store
    this.stored = initial
    this.onChange = onChange
  }

  get value(): Value {
    return this.waiting.reduce((value, change) => change(value), this.stored)
  }

  get hasUnsaved(): boolean {
    return this.waiting.length > 0
  }

  async load(): Promise<void> {
    const saves = this.saveCount
    const stored = await this.store.load()
    // A save made meanwhile knows better than what was read before it.
    if (!this.saving && saves === this.saveCount) this.stored = stored
  }

  edit(change: Change<Value>): Promise<void> {
    this.waiting.push(change)
    this.onChange()
    return this.save()
  }

  /** One save at a time; changes made meanwhile go together in the next one. */
  save(): Promise<void> {
    this.saving ??= this.saveAll().finally(() => {
      this.saving = undefined
      this.onChange()
    })
    return this.saving
  }

  private async saveAll(): Promise<void> {
    while (this.waiting.length > 0) {
      const batch = [...this.waiting]
      this.stored = await this.store.update((current) =>
        batch.reduce((value, change) => change(value), current),
      )
      this.waiting = this.waiting.slice(batch.length)
      this.saveCount++
      this.onChange()
    }
  }
}
