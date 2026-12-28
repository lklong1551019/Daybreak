import type { Topic } from './article.ts'

export interface Section {
  readonly id: string
  readonly name: string
  /** Feed address. Hacker News has none: its adapter knows where to ask. */
  readonly url?: string
  readonly topic: Topic
  readonly enabled: boolean
}

export interface Source {
  readonly id: string
  readonly name: string
  readonly kind: 'rss' | 'hacker-news'
  readonly enabled: boolean
  readonly sections: readonly Section[]
}

export interface Taste {
  /** 0 hides a topic, 3 wants as much of it as possible. */
  readonly topics: Readonly<Record<Topic, number>>
  /** Free-form interests, such as "Compose performance". */
  readonly likes: readonly string[]
  /** Interests the reader wants less of. A hint for ranking, not a filter. */
  readonly dislikes: readonly string[]
  /** An article with one of these in its title or description is dropped. */
  readonly hiddenKeywords: readonly string[]
}

export interface Settings {
  readonly sources: readonly Source[]
  readonly taste: Taste
}

/** What is switched on: enabled sources, each with only its enabled sections. */
export function activeSources(sources: readonly Source[]): Source[] {
  return sources
    .filter((source) => source.enabled)
    .map((source) => ({
      ...source,
      sections: source.sections.filter((section) => section.enabled),
    }))
    .filter((source) => source.sections.length > 0)
}

export function setSourceEnabled(
  sources: readonly Source[],
  id: string,
  enabled: boolean,
): Source[] {
  return sources.map((source) => (source.id === id ? { ...source, enabled } : source))
}

export function setSectionEnabled(
  sources: readonly Source[],
  sourceId: string,
  sectionId: string,
  enabled: boolean,
): Source[] {
  return sources.map((source) =>
    source.id === sourceId
      ? {
          ...source,
          sections: source.sections.map((section) =>
            section.id === sectionId ? { ...section, enabled } : section,
          ),
        }
      : source,
  )
}

/** The web address in a text the reader typed, or undefined when there is none. */
export function webAddress(text: string): string | undefined {
  const url = URL.parse(text.trim())
  const isWeb = url?.protocol === 'https:' || url?.protocol === 'http:'
  return isWeb && url.hostname.includes('.') ? url.href : undefined
}

/** Feeds have to be secure: what they say ends up in the paper. */
export function feedAddress(text: string): string | undefined {
  const address = webAddress(text)
  return address?.startsWith('https:') ? address : undefined
}

/** Adds a feed as a source of its own. One already listed is switched on instead. */
export function addFeed(sources: readonly Source[], address: string, topic: Topic): Source[] {
  const known = sources.find(({ sections }) => sections.some(({ url }) => url === address))
  if (known) {
    const section = known.sections.find(({ url }) => url === address)!
    return setSectionEnabled(setSourceEnabled(sources, known.id, true), known.id, section.id, true)
  }
  const name = new URL(address).hostname.replace(/^www\./, '')
  const section = { id: 'all', name: 'Tất cả', url: address, topic, enabled: true }
  return [...sources, { id: address, name, kind: 'rss', enabled: true, sections: [section] }]
}

/** Added by the reader, so it can be removed; the built-in ones can only be switched off. */
export const isAdded = (source: Source): boolean => source.id.startsWith('https://')

export const removeSource = (sources: readonly Source[], id: string): Source[] =>
  sources.filter((source) => source.id !== id)
