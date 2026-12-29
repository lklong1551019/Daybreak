import {
  type Article,
  type Day,
  defaultSettings,
  type Edition,
  type Settings,
  type Source,
  type Suggestion,
  type UsageRecord,
} from '@daybreak/domain'
import {
  type ArticleReader,
  type EditionStore,
  type FeedReader,
  type JobState,
  type LanguageModel,
  type Log,
  MessageRefusedError,
  type Messenger,
  type ModelRequest,
  type SuggestionStore,
  type UsageLog,
} from '../ports.ts'

// In-memory ports. The tests use them, and so does the job's dry run.

export class FakeFeedReader implements FeedReader {
  readonly kind: Source['kind']
  private readonly articles: readonly Article[]
  private readonly problems: readonly string[]
  constructor(
    kind: Source['kind'],
    articles: readonly Article[],
    problems: readonly string[] = [],
  ) {
    this.kind = kind
    this.articles = articles
    this.problems = problems
  }
  async read(source: Source) {
    return {
      articles: this.articles.filter(({ sourceId }) => sourceId === source.id),
      problems: this.problems,
    }
  }
}

export class MemoryEditions implements EditionStore {
  readonly saved = new Map<Day, Edition | undefined>()
  constructor(days: readonly Day[] = []) {
    for (const day of days) this.saved.set(day, undefined)
  }
  async load(day: Day) {
    return this.saved.get(day)
  }
  async save(edition: Edition) {
    this.saved.set(edition.day, edition)
  }
  async days() {
    return [...this.saved.keys()]
  }
  async delete(day: Day) {
    this.saved.delete(day)
  }
}

export class MemoryState {
  current: JobState
  constructor(state: JobState = {}) {
    this.current = state
  }
  async load() {
    return this.current
  }
  async save(state: JobState) {
    this.current = state
  }
}

export class FakeMessenger implements Messenger {
  readonly sent: string[] = []
  readonly messageLimit: number
  private readonly refuses: (text: string) => boolean
  constructor(refuses: (text: string) => boolean = () => false, messageLimit = 2000) {
    this.refuses = refuses
    this.messageLimit = messageLimit
  }
  async send(text: string) {
    if (this.refuses(text)) throw new MessageRefusedError('test')
    this.sent.push(text)
  }
}

/** Answers each request with `reply`; every request costs 1000 tokens. */
export class FakeModel implements LanguageModel {
  readonly requests: ModelRequest[] = []
  private readonly reply: (request: ModelRequest) => unknown
  constructor(reply: (request: ModelRequest) => unknown) {
    this.reply = reply
  }
  async ask(request: ModelRequest) {
    this.requests.push(request)
    const usage = { inputTokens: 900, outputTokens: 100, estimatedCostUsd: 0.01 }
    return { output: this.reply(request), usage }
  }
}

export class MemoryUsage implements UsageLog {
  records: readonly UsageRecord[]
  constructor(records: readonly UsageRecord[] = []) {
    this.records = records
  }
  async load() {
    return this.records
  }
  async save(records: readonly UsageRecord[]) {
    this.records = records
  }
}

export class MemorySuggestions implements SuggestionStore {
  saved: readonly Suggestion[]
  constructor(suggestions: readonly Suggestion[] = []) {
    this.saved = suggestions
  }
  async load() {
    return this.saved
  }
  async save(suggestions: readonly Suggestion[]) {
    this.saved = suggestions
  }
}

export const fixedArticles = (text = '', imageUrl?: string): ArticleReader => ({
  read: async () => ({ text, ...(imageUrl === undefined ? {} : { imageUrl }) }),
})

export const fixedSettings = (settings: Settings = defaultSettings) => ({
  load: async () => settings,
})

export class MemoryLog implements Log {
  readonly lines: string[] = []
  info(text: string) {
    this.lines.push(text)
  }
  warn(text: string) {
    this.lines.push(`warn: ${text}`)
  }
}
