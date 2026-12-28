/** A value React can watch through `useSyncExternalStore`. */
export class Observable<Value> {
  private current: Value
  private readonly listeners = new Set<() => void>()

  constructor(initial: Value) {
    this.current = initial
  }

  readonly get = (): Value => this.current

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  protected set(value: Value): void {
    if (value === this.current) return
    this.current = value
    for (const listener of this.listeners) listener()
  }
}
