import {
  type Edition,
  isDay,
  type ReadingMark,
  type RunReport,
  type Settings,
  type Source,
  type Suggestion,
  type Taste,
  type TasteLink,
  topics,
  type UsageRecord,
  wants,
} from '@daybreak/domain'
import { z } from 'zod'

// The JSON files in Drive. A change an older build would misread needs a new `version`.

const version = z.literal(1)
const topic = z.enum(topics)
const day = z.string().refine(isDay, 'not a calendar day')
const instant = z.iso.datetime().transform((text) => new Date(text))
const webAddress = z.url({ protocol: /^https?$/ })

const editionFile = z.object({
  version,
  day,
  newsDay: day,
  createdAt: instant,
  items: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      summary: z.string(),
      brief: z.exactOptional(z.string()),
      url: webAddress,
      sourceName: z.string(),
      topic,
      reason: z.string(),
      publishedAt: instant,
      imageUrl: z.exactOptional(webAddress),
      alsoIn: z.array(z.object({ sourceName: z.string(), url: webAddress })),
    }),
  ),
})

const sourcesFile = z.object({
  version,
  sources: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string(),
      kind: z.enum(['rss', 'hacker-news']),
      enabled: z.boolean(),
      sections: z.array(
        z.object({
          id: z.string().min(1),
          name: z.string(),
          url: z.exactOptional(z.url({ protocol: /^https$/ })),
          topic,
          enabled: z.boolean(),
        }),
      ),
    }),
  ),
})

const weight = z.number().min(0).max(3)
const tasteFile = z.object({
  version,
  topics: z.record(topic, weight),
  likes: z.array(z.string()),
  dislikes: z.array(z.string()).default([]),
  hiddenKeywords: z.array(z.string()),
})

const count = z.int().min(0)
const usageFile = z.object({
  version,
  records: z.array(
    z.object({
      day,
      step: z.string(),
      requests: count,
      inputTokens: count,
      outputTokens: count,
      estimatedCostUsd: z.number().min(0),
    }),
  ),
})

const jobStateFile = z.object({
  version,
  digestDay: z.exactOptional(day),
  report: z.exactOptional(
    z.object({
      startedAt: instant,
      finishedAt: instant,
      sources: z.array(z.object({ id: z.string(), articles: count, complete: z.boolean() })),
    }),
  ),
})

const readingFile = z.object({
  version,
  marks: z.array(z.object({ day, id: z.string(), read: z.boolean(), later: z.boolean() })),
})

const want = z.enum(wants)
const inboxFile = z.object({
  version,
  links: z.array(z.object({ url: webAddress, want, title: z.exactOptional(z.string()) })),
})
const suggestionsFile = z.object({
  version,
  suggestions: z.array(
    z.object({ url: webAddress, want, title: z.string(), phrases: z.array(z.string()) }),
  ),
})

/** The file exists but is not what this build expects. Names the field, never its value. */
export class UnreadableFileError extends Error {
  constructor(file: string, detail: string) {
    super(`${file} is unreadable: ${detail}`)
    this.name = 'UnreadableFileError'
  }
}

function decoder<Schema extends z.ZodType>(file: string, schema: Schema) {
  return (text: string): z.output<Schema> => {
    let json: unknown
    try {
      json = JSON.parse(text)
    } catch {
      throw new UnreadableFileError(file, 'not JSON')
    }
    const result = schema.safeParse(json)
    if (result.success) return result.data
    const issue = result.error.issues[0]
    throw new UnreadableFileError(file, `${issue?.path.join('.') || 'root'} (${issue?.code})`)
  }
}

const encode = (value: object) => JSON.stringify({ version: 1, ...value })

const readEdition = decoder('edition', editionFile)
const readSources = decoder('sources', sourcesFile)
const readTaste = decoder('taste', tasteFile)
const readJobState = decoder('job-state', jobStateFile)
const readUsage = decoder('usage', usageFile)
const readReading = decoder('reading', readingFile)
const readInbox = decoder('inbox', inboxFile)
const readSuggestions = decoder('suggestions', suggestionsFile)

export function decodeEdition(text: string): Edition {
  const { version: _, ...edition } = readEdition(text)
  return edition
}
export const encodeEdition = (edition: Edition): string => encode(edition)

export const decodeSources = (text: string): readonly Source[] => readSources(text).sources
export const encodeSources = (sources: Settings['sources']): string => encode({ sources })

export function decodeTaste(text: string): Taste {
  const { version: _, ...taste } = readTaste(text)
  return taste
}
export const encodeTaste = (taste: Taste): string => encode(taste)

/** The same shape as `JobState` in the application layer, which this package cannot see. */
interface JobStateFile {
  readonly digestDay?: string
  readonly report?: RunReport
}

export function decodeJobState(text: string): JobStateFile {
  const { version: _, ...state } = readJobState(text)
  return state
}
export const encodeJobState = (state: JobStateFile): string => encode(state)

export const decodeUsage = (text: string): readonly UsageRecord[] => readUsage(text).records
export const encodeUsage = (records: readonly UsageRecord[]): string => encode({ records })

export const decodeReading = (text: string): readonly ReadingMark[] => readReading(text).marks
export const encodeReading = (marks: readonly ReadingMark[]): string => encode({ marks })

export const decodeInbox = (text: string): readonly TasteLink[] => readInbox(text).links
export const encodeInbox = (links: readonly TasteLink[]): string => encode({ links })

export const decodeSuggestions = (text: string): readonly Suggestion[] =>
  readSuggestions(text).suggestions
export const encodeSuggestions = (suggestions: readonly Suggestion[]): string =>
  encode({ suggestions })
