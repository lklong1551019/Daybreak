import type {
  Article,
  Day,
  Edition,
  RunReport,
  Settings,
  Source,
  Suggestion,
  TasteLink,
  TokenUsage,
  UsageRecord,
} from '@daybreak/domain'

// What the use cases need from the outside world. Each adapter implements one of these.

export interface Clock {
  now(): Date
}

/** From `start`, up to but not including `end`. */
export interface TimeWindow {
  readonly start: Date
  readonly end: Date
}

export interface FeedResult {
  /** May reach outside the window: a feed gives what it has. */
  readonly articles: readonly Article[]
  /** Sections that failed or may be incomplete, in words fit for a log. */
  readonly problems: readonly string[]
}

/** Reads one kind of source. A section that fails is a problem, never an exception. */
export interface FeedReader {
  readonly kind: Source['kind']
  read(source: Source, window: TimeWindow): Promise<FeedResult>
}

/** Reads the page of an article. The text is empty when that fails, never an exception. */
export interface ArticleReader {
  read(url: string): Promise<ArticlePage>
}

export interface ArticlePage {
  /** Empty when the page could not be read. */
  readonly text: string
  /** The picture the page gives for sharing it. */
  readonly imageUrl?: string
}

export interface EditionStore {
  load(day: Day): Promise<Edition | undefined>
  /** Replaces the edition of the same day, if there is one. */
  save(edition: Edition): Promise<void>
  days(): Promise<Day[]>
  /** Permanent: nothing goes to a trash. */
  delete(day: Day): Promise<void>
}

export interface SettingsStore {
  /** The defaults, until the reader has saved something. */
  load(): Promise<Settings>
}

export interface JobState {
  /** The last morning whose digest went out. */
  readonly digestDay?: Day
  /** How the last printed edition was made, for the apps to show. */
  readonly report?: RunReport
}

export interface JobStateStore {
  load(): Promise<JobState>
  save(state: JobState): Promise<void>
}

export interface Messenger {
  /** Longest text one message can hold. */
  readonly messageLimit: number
  /** Throws `MessageRefusedError` when the service will not carry this wording. */
  send(text: string): Promise<void>
}

export class MessageRefusedError extends Error {
  constructor(detail: string) {
    super(`message refused: ${detail}`)
    this.name = 'MessageRefusedError'
  }
}

export interface ModelRequest {
  readonly system: string
  readonly prompt: string
  /** JSON Schema the answer has to match. */
  readonly schema: Readonly<Record<string, unknown>>
}

export interface ModelAnswer {
  readonly output: unknown
  readonly usage: TokenUsage
}

export interface LanguageModel {
  ask(request: ModelRequest): Promise<ModelAnswer>
}

export interface UsageLog {
  load(): Promise<readonly UsageRecord[]>
  save(records: readonly UsageRecord[]): Promise<void>
}

/** Links the apps left to learn from. The job only reads them. */
export interface LinkInbox {
  load(): Promise<readonly TasteLink[]>
}

export interface SuggestionStore {
  load(): Promise<readonly Suggestion[]>
  save(suggestions: readonly Suggestion[]): Promise<void>
}

export interface Log {
  info(text: string): void
  warn(text: string): void
}
