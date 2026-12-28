import { addDays, defaultSettings, type Edition } from '@daybreak/domain'
import { describe, expect, test } from 'vitest'
import { DriveClient, DriveError } from './driveClient.ts'
import { DriveEditions, driveSettings, jobFiles, readerFiles } from './driveStores.ts'
import { GoogleAuth } from './googleAuth.ts'
import { FakeDrive } from './testing/fakeDrive.ts'

const auth = { accessToken: async () => 'temp' }
const noSleep = async () => {}
const client = (drive: FakeDrive, space = 'main') =>
  new DriveClient(auth, space, drive.fetch, noSleep)
const edition = (day: string): Edition => ({
  day,
  newsDay: addDays(day, -1),
  createdAt: new Date(0),
  items: [],
})

describe('DriveEditions', () => {
  test('saves one file a day in one folder, and writes over it the second time', async () => {
    const drive = new FakeDrive()
    const editions = new DriveEditions(client(drive))
    await editions.save(edition('2026-12-27'))
    await editions.save(edition('2026-12-28'))
    await editions.save(edition('2026-12-28'))
    expect(drive.names()).toEqual([
      'Daybreak',
      'edition-2026-12-27.json',
      'edition-2026-12-28.json',
    ])
    expect(drive.files.get('file-2')!.parents).toEqual(['file-1'])
    expect(await editions.days()).toEqual(['2026-12-27', '2026-12-28'])
    expect(await editions.load('2026-12-27')).toEqual(edition('2026-12-27'))
    expect(await editions.load('2026-12-29')).toBeUndefined()
  })

  test('deletes for good, including a duplicate of the day', async () => {
    const drive = new FakeDrive()
    const editions = new DriveEditions(client(drive))
    await editions.save(edition('2026-12-20'))
    drive.files.set('copy', { ...drive.files.get('file-2')! })
    await editions.delete('2026-12-20')
    expect(drive.names()).toEqual(['Daybreak'])
    expect(drive.requests).toContain('DELETE file-2')
  })

  test('a test space never sees or deletes real files', async () => {
    const drive = new FakeDrive()
    await new DriveEditions(client(drive)).save(edition('2026-12-20'))
    const probe = new DriveEditions(client(drive, 'probe'))
    expect(await probe.days()).toEqual([])
    await probe.delete('2026-12-20')
    expect(drive.names()).toContain('edition-2026-12-20.json')
  })

  test('reads every page, and skips a day it cannot read', async () => {
    const drive = new FakeDrive()
    drive.pageSize = 2
    const editions = new DriveEditions(client(drive))
    for (const day of ['2026-12-26', '2026-12-27', '2026-12-28']) await editions.save(edition(day))
    drive.files.get('file-2')!.appProperties['daybreakDay'] = 'long ago'
    expect(await editions.days()).toEqual(['2026-12-27', '2026-12-28'])
  })
})

test('loads every edition, newest first, and names the ones it cannot read', async () => {
  const drive = new FakeDrive()
  const editions = new DriveEditions(client(drive))
  for (const day of ['2026-12-26', '2026-12-27', '2026-12-28']) await editions.save(edition(day))
  drive.files.get('file-2')!.content = '{"version":2}'
  expect(await editions.loadAll()).toEqual({
    editions: [edition('2026-12-28'), edition('2026-12-27')],
    unreadable: ['2026-12-26'],
  })
})

test('two devices change one file in turn without losing a change', async () => {
  const drive = new FakeDrive()
  const [web, mac] = [readerFiles(client(drive)), readerFiles(client(drive))]
  const mark = (id: string) => ({ day: '2026-12-28', id, read: true, later: false })
  await web.reading.update((marks) => [...marks, mark('a')])
  expect(await mac.reading.update((marks) => [...marks, mark('b')])).toHaveLength(2)
  expect(await web.reading.load()).toEqual([mark('a'), mark('b')])
})

test('settings are the defaults until an app writes a file', async () => {
  const drive = new FakeDrive()
  const settings = driveSettings(client(drive))
  expect(await settings.load()).toEqual(defaultSettings)
  const sources = defaultSettings.sources.slice(0, 1)
  await readerFiles(client(drive)).sources.save(sources)
  expect(await settings.load()).toEqual({ sources, taste: defaultSettings.taste })
})

test('job state round trips', async () => {
  const state = jobFiles(client(new FakeDrive())).state
  expect(await state.load()).toEqual({})
  await state.save({ digestDay: '2026-12-28' })
  expect(await state.load()).toEqual({ digestDay: '2026-12-28' })
})

test('usage starts empty and round trips', async () => {
  const usage = jobFiles(client(new FakeDrive())).usage
  expect(await usage.load()).toEqual([])
  const tokens = { inputTokens: 9, outputTokens: 1, estimatedCostUsd: 0.01 }
  await usage.save([{ day: '2026-12-28', step: 'rank', requests: 1, ...tokens }])
  expect(await usage.load()).toHaveLength(1)
})

describe('failures', () => {
  const replying = (...replies: Response[]) => {
    let calls = 0
    const fetch = async () => replies[Math.min(calls++, replies.length - 1)]!.clone()
    return { fetch, calls: () => calls }
  }

  test('retries server errors and rate limits', async () => {
    const limited = new Response('userRateLimitExceeded', { status: 403 })
    const server = replying(new Response('', { status: 503 }), limited, new Response('text'))
    expect(await new DriveClient(auth, 'main', server.fetch, noSleep).read('x')).toBe('text')
    expect(server.calls()).toBe(3)
  })

  test('does not retry a refusal, and says what failed', async () => {
    const server = replying(new Response('', { status: 401 }))
    const drive = new DriveClient(auth, 'main', server.fetch, noSleep)
    await expect(drive.read('x')).rejects.toThrow(new DriveError('read', 401))
    expect(server.calls()).toBe(1)
  })

  test('deleting a file that is already gone is fine', async () => {
    const server = replying(new Response('', { status: 404 }))
    await new DriveClient(auth, 'main', server.fetch, noSleep).delete('x')
  })
})

describe('GoogleAuth', () => {
  const credentials = { clientId: 'temp', clientSecret: 'temp', refreshToken: 'temp' }

  test('asks for one token per run', async () => {
    let calls = 0
    const google = new GoogleAuth(credentials, async () => {
      calls += 1
      return Response.json({ access_token: 'temp' })
    })
    await Promise.all([google.accessToken(), google.accessToken()])
    expect(calls).toBe(1)
  })

  test('says why a sign-in failed', async () => {
    const google = new GoogleAuth(credentials, async () =>
      Response.json({ error: 'invalid_grant' }, { status: 400 }),
    )
    await expect(google.accessToken()).rejects.toThrow('invalid_grant')
  })
})
