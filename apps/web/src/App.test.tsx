// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { App } from './App.tsx'
import { DemoSession, demoLibrary, MemoryValue } from './data/demo.ts'
import type { Library } from './model/library.ts'
import { Paper } from './model/paper.ts'
import { routes } from './model/routes.ts'

const now = new Date('2026-12-28T01:00:00Z')

beforeEach(() => {
  window.location.hash = ''
  window.scrollTo = vi.fn()
})
afterEach(cleanup)

function open(address: string = routes.today, changes: Partial<Library> = {}) {
  window.location.hash = address
  const library = { ...demoLibrary(now), ...changes }
  const session = new DemoSession('signedIn')
  const paper = new Paper(
    library,
    () => 'offline',
    () => now,
  )
  render(<App paper={paper} session={session} />)
  return { library, session }
}

const click = (name: string | RegExp, role = 'button') =>
  fireEvent.click(screen.getByRole(role, { name }))

describe('today', () => {
  test('shows the edition, each story linked to its paper', async () => {
    open()
    const title = /Đọc trace để tìm chỗ Compose/
    const link = await screen.findByRole('link', { name: title })
    expect(link.getAttribute('href')).toBe('https://example.com/0')
    expect(link.getAttribute('rel')).toContain('noreferrer')
    expect(screen.getByText('Thứ Hai, 28 tháng 12, 2026', { exact: false })).toBeTruthy()
  })

  test('says so when the paper has not come out yet', async () => {
    const { editions } = await demoLibrary(now).editions.loadAll()
    const loadAll = async () => ({ editions: editions.slice(1), unreadable: [] })
    open(routes.today, { editions: { loadAll } })
    expect(await screen.findByText(/Số báo hôm nay chưa ra/)).toBeTruthy()
  })

  test('a picture that fails gives way to the drawing, or to nothing on a short story', async () => {
    open()
    await screen.findByRole('link', { name: 'Mở bài gốc' })
    for (const [story, drawings] of [
      ['.lead', 1],
      ['.short', 0],
    ] as const) {
      const picture = document.querySelector(`${story} img`)!
      expect(picture.getAttribute('referrerpolicy')).toBe('no-referrer')
      const parent = picture.closest('article')!
      fireEvent.error(picture)
      expect(parent.querySelectorAll('img')).toHaveLength(0)
      expect(parent.querySelectorAll('.sunrise')).toHaveLength(drawings)
    }
  })

  test('a page left open loads the paper once it is out', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    try {
      const { editions } = await demoLibrary(now).editions.loadAll()
      let isOut = false
      const loadAll = async () => ({
        editions: isOut ? editions : editions.slice(1),
        unreadable: [],
      })
      open(routes.today, { editions: { loadAll } })
      await screen.findByText(/Số báo hôm nay chưa ra/)
      isOut = true
      vi.advanceTimersByTime(10 * 60_000)
      await vi.waitFor(() => expect(screen.queryByText(/Số báo hôm nay chưa ra/)).toBeNull())
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('reading', () => {
  test('a story put aside shows under Đọc sau, and opening it marks it read', async () => {
    const { library } = open()
    const [first] = await screen.findAllByRole('button', { name: 'Đọc sau' })
    fireEvent.click(first!)
    fireEvent.click(screen.getByRole('link', { name: 'Mở bài gốc' }))
    click(/^Đọc sau/, 'link')
    expect(await screen.findByRole('heading', { name: 'Đọc sau' })).toBeTruthy()
    expect(screen.getAllByRole('article')).toHaveLength(1)
    await vi.waitFor(async () =>
      expect(await library.reading.load()).toMatchObject([{ read: true, later: true }]),
    )
  })

  test('putting a story aside can be undone from the message', async () => {
    const { library } = open()
    const [bookmark] = await screen.findAllByRole('button', { name: /^Đọc sau: / })
    fireEvent.click(bookmark!)
    expect(bookmark!.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('Đã lưu vào Đọc sau')).toBeTruthy()
    click('Hoàn tác')
    expect(bookmark!.getAttribute('aria-pressed')).toBe('false')
    expect(screen.queryByText('Đã lưu vào Đọc sau')).toBeNull()
    await vi.waitFor(async () =>
      expect((await library.reading.load()).some(({ later }) => later)).toBe(false),
    )
  })

  test('an older edition opens from the last seven days', async () => {
    open(routes.week)
    fireEvent.click(await screen.findByRole('link', { name: 'Chủ Nhật, 27/12' }))
    expect(await screen.findByText('Chủ Nhật, 27 tháng 12, 2026', { exact: false })).toBeTruthy()
  })

  test('an expired edition says why it is gone', async () => {
    open('#/so-bao/2026-12-01')
    expect(await screen.findByText(/Tin chỉ được giữ 7 ngày/)).toBeTruthy()
  })
})

describe('sources', () => {
  test('switches a source off and adds a feed', async () => {
    const { library } = open(routes.sources)
    fireEvent.click(await screen.findByRole('switch', { name: 'Thanh Niên' }))
    const input = screen.getByLabelText('Thêm nguồn bằng link RSS')
    fireEvent.change(input, { target: { value: 'http://example.com/rss' } })
    click('Thêm nguồn')
    expect(screen.getByText(/phải bắt đầu bằng https/)).toBeTruthy()
    fireEvent.change(input, { target: { value: 'https://example.com/rss' } })
    click('Thêm nguồn')
    expect(await screen.findByText('Nguồn bạn thêm')).toBeTruthy()
    await vi.waitFor(async () => {
      const sources = await library.sources.load()
      expect(sources.find(({ id }) => id === 'thanhnien')?.enabled).toBe(false)
      expect(sources.at(-1)?.name).toBe('example.com')
    })
  })

  test('adds and removes a hidden keyword', async () => {
    const { library } = open(routes.sources)
    fireEvent.click(await screen.findByRole('button', { name: 'Bỏ showbiz' }))
    fireEvent.change(screen.getByLabelText('Thêm từ khóa'), { target: { value: 'giật gân' } })
    click('Thêm')
    await vi.waitFor(async () => {
      const { hiddenKeywords } = await library.taste.load()
      expect(hiddenKeywords).not.toContain('showbiz')
      expect(hiddenKeywords.at(-1)).toBe('giật gân')
    })
  })
})

describe('taste', () => {
  test('saves the guesses the reader leaves ticked', async () => {
    const { library } = open(routes.taste)
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Android' }))
    click('Lưu vào gu')
    await vi.waitFor(async () => {
      const { likes } = await library.taste.load()
      expect(likes).toContain('Perfetto')
      expect(await library.inbox.load()).toHaveLength(1)
    })
    expect(screen.queryByText('Có vẻ bạn thích')).toBeNull()
  })

  test('takes a pasted link, and refuses what is not one', async () => {
    const { library } = open(routes.taste)
    const input = await screen.findByLabelText('Link bài viết')
    fireEvent.change(input, { target: { value: 'compose' } })
    click('Thích kiểu này')
    expect(screen.getByText(/chưa phải là một link/)).toBeTruthy()
    fireEvent.change(input, { target: { value: 'https://example.com/deals' } })
    click('Bớt kiểu này')
    expect(await screen.findByText('https://example.com/deals')).toBeTruthy()
    await vi.waitFor(async () =>
      expect((await library.inbox.load()).at(-1)).toEqual({
        url: 'https://example.com/deals',
        want: 'less',
      }),
    )
  })

  test('sets how much of a topic to show', async () => {
    const { library } = open(routes.taste)
    const politics = await screen.findByRole('group', { name: 'Chính trị trong nước' })
    fireEvent.click(within(politics).getByRole('radio', { name: 'Ít' }))
    await vi.waitFor(async () => expect((await library.taste.load()).topics.politics).toBe(1))
  })

  test('a story can ask for less of its kind, and take it back', async () => {
    const { library } = open()
    const [less] = await screen.findAllByRole('button', { name: 'Bớt tin kiểu này' })
    const before = (await library.inbox.load()).length
    fireEvent.click(less!)
    fireEvent.click(await screen.findByRole('button', { name: 'Sẽ bớt từ sáng mai' }))
    await vi.waitFor(async () => expect(await library.inbox.load()).toHaveLength(before))
  })
})

test('the token screen reads out the day the reader points at', async () => {
  open(routes.usage)
  const bar = await screen.findByRole('button', { name: /^27\/12: input/ })
  fireEvent.focus(bar)
  expect(within(screen.getByRole('figure')).getByText(/^27\/12: input 30K/)).toBeTruthy()
  expect(screen.getByRole('row', { name: /Chấm điểm tiêu đề 1 14K 4K/ })).toBeTruthy()
})

describe('when something is wrong', () => {
  test('offers another try when a change could not be saved', async () => {
    const reading = new MemoryValue([])
    const update = reading.update.bind(reading)
    reading.update = () => Promise.reject(new TypeError('offline'))
    open(routes.today, { reading })
    fireEvent.click((await screen.findAllByRole('button', { name: 'Đọc sau' }))[0]!)
    expect((await screen.findByRole('alert')).textContent).toContain('chưa được lưu')
    reading.update = update
    click('Thử lại')
    await vi.waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(reading.value).toHaveLength(1)
  })

  test('keeps the page readable when the hour is over', async () => {
    const { session } = open()
    await screen.findByRole('link', { name: 'Mở bài gốc' })
    session.expire()
    expect(await screen.findByText(/Phiên Google đã hết/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Mở bài gốc' })).toBeTruthy()
    click('Tiếp tục')
    await vi.waitFor(() => expect(screen.queryByText(/Phiên Google đã hết/)).toBeNull())
  })

  test('signing out hides the paper', async () => {
    open()
    await screen.findByRole('link', { name: 'Mở bài gốc' })
    click('Đăng xuất')
    expect(await screen.findByRole('button', { name: 'Đăng nhập bằng Google' })).toBeTruthy()
    expect(screen.queryByRole('article')).toBeNull()
  })
})
