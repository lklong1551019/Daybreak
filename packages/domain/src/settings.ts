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
