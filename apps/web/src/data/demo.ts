import {
  addDays,
  dayOf,
  defaultSettings,
  type Edition,
  type EditionItem,
  startOfDay,
  type Topic,
  type UsageRecord,
} from '@daybreak/domain'
import type { Change, Editable, Library } from '../model/library.ts'
import { Observable } from '../model/observable.ts'
import type { Session, SignInState } from '../model/session.ts'

// An invented paper in memory: `?demo`, the component tests, and the browser tests.

export class DemoSession extends Observable<SignInState> implements Session {
  async signIn() {
    this.set('signedIn')
  }
  signOut() {
    this.set('signedOut')
  }
  expire() {
    this.set('expired')
  }
}

export const demoSession: Session = new DemoSession('signedIn')

export class MemoryValue<Value> implements Editable<Value> {
  value: Value
  constructor(value: Value) {
    this.value = value
  }
  async load() {
    return this.value
  }
  async update(change: Change<Value>) {
    this.value = change(this.value)
    return this.value
  }
}

const picture = (hue: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 60"><rect width="120" height="60" fill="hsl(${hue} 30% 88%)"/><circle cx="84" cy="24" r="12" fill="hsl(${hue} 45% 45%)"/><path d="M0 60 40 26 72 60z" fill="hsl(${hue} 35% 30%)"/></svg>`,
  )}`

const stories: readonly [Topic, string, string, string, number?][] = [
  [
    'android',
    'Android Weekly',
    'Đọc trace để tìm chỗ Compose vẽ lại thừa trong danh sách dài',
    'Bài hướng dẫn đi từ một khung hình bị giật, lần theo trace tới tham số không ổn định, rồi sửa bằng cách tách state xuống sâu hơn. Tác giả so sánh trước và sau trên cùng một màn hình cuộn.',
    170,
  ],
  [
    'politics',
    'Báo Mẫu',
    'Quốc hội bàn dự án luật mới, điểm nào còn tranh luận',
    'Hai báo cùng đưa. Tóm lại hai luồng ý kiến chính.',
    20,
  ],
  [
    'politics',
    'Báo Mẫu',
    'Chính phủ sắp xếp lại đầu mối quản lý, việc gì thay đổi với người dân',
    'Thủ tục gộp về một nơi, thời hạn giữ nguyên.',
  ],
  [
    'tech',
    'Tech Sample',
    'Chạy mô hình nhỏ ngay trên điện thoại: được gì, mất gì',
    'So sánh độ trễ, pin và quyền riêng tư.',
    210,
  ],
  [
    'tech',
    'Tech Sample',
    'Vì sao một dự án mã nguồn mở viết lại phần lõi bằng Rust',
    'Nhóm phát triển nêu ba lỗi bộ nhớ họ không muốn gặp lại.',
  ],
  [
    'science',
    'Khoa Học Mẫu',
    'Kính thiên văn nhìn lại buổi đầu của các thiên hà',
    'Dữ liệu mới khiến nhóm nghiên cứu phải chỉnh mô hình cũ.',
    260,
  ],
  [
    'science',
    'Khoa Học Mẫu',
    'Giấc ngủ và trí nhớ: thí nghiệm mới nói gì',
    'Mẫu còn nhỏ, nên đọc như gợi ý hơn là kết luận.',
    300,
  ],
  [
    'world',
    'Báo Mẫu',
    'Vòng đàm phán khí hậu kết thúc với một thỏa thuận hẹp',
    'Các bên thống nhất cách đo, chưa thống nhất ai trả tiền.',
    120,
  ],
]

export function demoLibrary(now: Date): Library {
  const today = dayOf(now)
  const editions = Array.from({ length: 7 }, (_, age): Edition => {
    const day = addDays(today, -age)
    const start = startOfDay(addDays(day, -1)).getTime()
    // Each day leads with another story, so the days can be told apart.
    const order = [...stories.slice(age), ...stories.slice(0, age)]
    return {
      day,
      newsDay: addDays(day, -1),
      createdAt: startOfDay(day),
      items: order.map(([topic, sourceName, title, summary, hue], index): EditionItem => {
        const url = `https://example.com/${stories.findIndex((story) => story[2] === title)}`
        return {
          id: url,
          title,
          summary,
          url,
          sourceName,
          topic,
          reason: 'Thuộc chủ đề bạn theo dõi',
          publishedAt: new Date(start + (20 - index) * 3_600_000),
          ...(hue === undefined ? {} : { imageUrl: picture(hue) }),
          alsoIn:
            topic === 'politics' ? [{ sourceName: 'Báo Khác', url: 'https://example.org/1' }] : [],
        }
      }),
    }
  })
  const usage = editions.flatMap(({ day }, age): UsageRecord[] => {
    const step = (name: string, requests: number, input: number, output: number) => ({
      day,
      step: name,
      requests,
      inputTokens: input + age * 700,
      outputTokens: output + age * 300,
      estimatedCostUsd: (input * 2 + output * 10) / 1_000_000,
    })
    return [step('rank', 1, 14_000, 4_000), step('summarize', 2, 15_000, 5_000)]
  })
  return {
    editions: { loadAll: async () => ({ editions, unreadable: [] }) },
    state: new MemoryValue({
      digestDay: today,
      report: {
        startedAt: new Date(startOfDay(today).getTime() + 6.05 * 3_600_000),
        finishedAt: new Date(startOfDay(today).getTime() + 6.1 * 3_600_000),
        sources: defaultSettings.sources.map(({ id }, index) => ({
          id,
          articles: index === 2 ? 0 : 12 + index,
          complete: index !== 2,
        })),
      },
    }),
    usage: new MemoryValue(usage),
    sources: new MemoryValue(defaultSettings.sources),
    taste: new MemoryValue(defaultSettings.taste),
    reading: new MemoryValue([]),
    inbox: new MemoryValue([
      { url: 'https://example.com/compose-performance', want: 'more' },
      { url: 'https://example.com/new', want: 'more' },
    ]),
    suggestions: new MemoryValue([
      {
        url: 'https://example.com/compose-performance',
        want: 'more',
        title: 'Đọc trace để tìm chỗ Compose vẽ lại thừa',
        phrases: ['Compose performance', 'Perfetto', 'Android'],
      },
    ]),
  }
}
