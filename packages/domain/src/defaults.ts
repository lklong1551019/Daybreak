import type { Topic } from './article.ts'
import type { Section, Settings, Source } from './settings.ts'

const section = (
  id: string,
  name: string,
  topic: Topic,
  url?: string,
  enabled = true,
): Section => ({
  id,
  name,
  topic,
  enabled,
  ...(url === undefined ? {} : { url }),
})

const rss = (id: string, name: string, sections: Section[]): Source => ({
  id,
  name,
  kind: 'rss',
  enabled: true,
  sections,
})

/** Used until the reader changes something in the app. */
export const defaultSettings: Settings = {
  sources: [
    // Section feeds, not the front page: they reach back far enough to hold all of yesterday.
    rss('vnexpress', 'VnExpress', [
      section('thoi-su', 'Thời sự', 'politics', 'https://vnexpress.net/rss/thoi-su.rss'),
      section('the-gioi', 'Thế giới', 'world', 'https://vnexpress.net/rss/the-gioi.rss'),
      section(
        'khoa-hoc-cong-nghe',
        'Khoa học công nghệ',
        'science',
        'https://vnexpress.net/rss/khoa-hoc-cong-nghe.rss',
      ),
      section(
        'kinh-doanh',
        'Kinh doanh',
        'other',
        'https://vnexpress.net/rss/kinh-doanh.rss',
        false,
      ),
    ]),
    rss('thanhnien', 'Thanh Niên', [
      section('thoi-su', 'Thời sự', 'politics', 'https://thanhnien.vn/rss/thoi-su.rss'),
      section('the-gioi', 'Thế giới', 'world', 'https://thanhnien.vn/rss/the-gioi.rss'),
    ]),
    rss('android-developers', 'Android Developers Blog', [
      section(
        'all',
        'Tất cả',
        'android',
        'https://android-developers.googleblog.com/feeds/posts/default',
      ),
    ]),
    rss('google-blog-android', 'Google Blog, mục Android', [
      section('all', 'Tất cả', 'android', 'https://blog.google/products/android/rss/'),
    ]),
    rss('9to5google', '9to5Google', [
      section('all', 'Tất cả', 'android', 'https://9to5google.com/feed/'),
    ]),
    rss('android-authority', 'Android Authority', [
      section('all', 'Tất cả', 'android', 'https://www.androidauthority.com/feed/'),
    ]),
    {
      id: 'hacker-news',
      name: 'Hacker News',
      kind: 'hacker-news',
      enabled: true,
      sections: [section('top', 'Nổi bật', 'tech')],
    },
  ],
  taste: {
    topics: { android: 3, tech: 2, politics: 2, world: 1, science: 1, other: 0.5 },
    likes: [
      'Android',
      'Jetpack Compose',
      'Kotlin',
      'AI',
      'LLM',
      'open source',
      'Quốc hội',
      'Chính phủ',
      'Thủ tướng',
      'Bộ Chính trị',
      'Tổng Bí thư',
      'Chủ tịch nước',
      'nghị định',
      'dự án luật',
    ],
    dislikes: [],
    hiddenKeywords: ['showbiz', 'hoa hậu', 'tai nạn', 'va chạm', 'giết người', 'tử vong'],
  },
}
