import { setSourceEnabled } from '@daybreak/domain'
import { describe, expect, test } from 'vitest'
import { demoLibrary, MemoryValue } from '../data/demo.ts'
import type { Change } from './library.ts'
import { Paper } from './paper.ts'

const now = new Date('2026-12-28T01:00:00Z')
const today = '2026-12-28'

/** Fails until told otherwise, like a Drive that cannot be reached. */
class FlakyValue<Value> extends MemoryValue<Value> {
  isDown = true
  override async update(change: Change<Value>) {
    if (this.isDown) throw new TypeError('offline')
    return super.update(change)
  }
}

const open = (changes: Partial<ReturnType<typeof demoLibrary>> = {}, clock = () => now) => {
  const library = { ...demoLibrary(now), ...changes }
  return { library, paper: new Paper(library, () => 'offline', clock) }
}

describe('Paper', () => {
  test('loads everything the screens need', async () => {
    const { paper } = open()
    expect(paper.get().status).toBe('empty')
    await paper.load()
    expect(paper.get()).toMatchObject({ status: 'ready', today, problem: undefined })
    expect(paper.get().editions).toHaveLength(7)
  })

  test('shows a change at once and saves it', async () => {
    const { library, paper } = open()
    await paper.load()
    const saving = paper.mark({ day: today, id: 'a', later: true })
    const mark = { day: today, id: 'a', read: false, later: true }
    expect(paper.get().reading).toEqual([mark])
    expect(paper.get().hasUnsaved).toBe(true)
    await saving
    expect(paper.get().hasUnsaved).toBe(false)
    expect(await library.reading.load()).toEqual([mark])
  })

  test('applies a change to what another device saved meanwhile', async () => {
    const { library, paper } = open()
    await paper.load()
    await library.sources.update((sources) => setSourceEnabled(sources, 'thanhnien', false))
    await paper.changeSources((sources) => setSourceEnabled(sources, 'vnexpress', false))
    const off = (await library.sources.load()).filter(({ enabled }) => !enabled)
    expect(off.map(({ id }) => id)).toEqual(['vnexpress', 'thanhnien'])
    expect(paper.get().sources).toEqual(await library.sources.load())
  })

  test('keeps a change it could not save, and saves it on the next try', async () => {
    const reading = new FlakyValue([] as never)
    const { paper } = open({ reading })
    await paper.load()
    await paper.mark({ day: today, id: 'a', read: true })
    expect(paper.get()).toMatchObject({ problem: 'offline', hasUnsaved: true })
    expect(paper.get().reading).toHaveLength(1)
    reading.isDown = false
    await paper.save()
    expect(paper.get()).toMatchObject({ problem: undefined, hasUnsaved: false })
    expect(reading.value).toHaveLength(1)
  })

  test('a failed load says why and keeps what was there', async () => {
    const { library, paper } = open()
    await paper.load()
    const failing = { loadAll: () => Promise.reject(new Error('down')) }
    Object.assign(library, { editions: failing })
    await paper.load()
    expect(paper.get()).toMatchObject({ status: 'ready', problem: 'offline' })
    expect(paper.get().editions).toHaveLength(7)
  })

  test('looks for the paper of the day only while it is missing', async () => {
    let time = new Date('2026-12-28T01:00:00Z')
    let loads = 0
    const { editions } = demoLibrary(now)
    const counted = { loadAll: () => (loads++, editions.loadAll()) }
    const { paper } = open({ editions: counted }, () => time)
    await paper.load()
    await paper.loadIfDue()
    expect(loads).toBe(1)
    time = new Date('2026-12-28T22:00:00Z') // 5 am the next day: too early
    await paper.loadIfDue()
    expect(loads).toBe(1)
    time = new Date('2026-12-28T23:10:00Z')
    await paper.loadIfDue()
    await paper.loadIfDue()
    expect(loads).toBe(3)
  })

  test('reloads only when the page was left open for a while', async () => {
    let time = now.getTime()
    let loads = 0
    const { editions } = demoLibrary(now)
    const counted = { loadAll: () => (loads++, editions.loadAll()) }
    const { paper } = open({ editions: counted }, () => new Date(time))
    await paper.load()
    await paper.reloadIfStale()
    expect(loads).toBe(1)
    time += 11 * 60_000
    await paper.reloadIfStale()
    expect(loads).toBe(2)
  })
})
