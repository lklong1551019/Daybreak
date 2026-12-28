import { expect, test } from 'vitest'
import { SyncedValue } from './syncedValue.ts'

test('a save made during a slow load is not undone by it', async () => {
  let finishLoad = (_: string[]) => {}
  const store = {
    load: () => new Promise<string[]>((resolve) => (finishLoad = resolve)),
    update: async (change: (current: string[]) => string[]) => change([]),
  }
  const value = new SyncedValue<string[]>(store, [], () => {})
  const loading = value.load()
  await value.edit((words) => [...words, 'new'])
  finishLoad([])
  await loading
  expect(value.value).toEqual(['new'])
})
