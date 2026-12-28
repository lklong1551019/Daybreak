export const topics = ['android', 'tech', 'politics', 'world', 'science', 'other'] as const
export type Topic = (typeof topics)[number]

/** One piece of news as a source published it. */
export interface Article {
  /** Canonical address: the same article always gets the same id. */
  readonly id: string
  /** Address to open, exactly as the source gave it. */
  readonly url: string
  readonly title: string
  readonly description: string
  readonly sourceId: string
  readonly sourceName: string
  /** Topic of the feed it came from: a first guess, before any ranking. */
  readonly topic: Topic
  readonly publishedAt: Date
  readonly imageUrl?: string
}

/** An article plus the other papers that ran the same story. */
export interface Story {
  readonly article: Article
  readonly alsoIn: readonly Article[]
}

export interface RankedStory extends Story {
  /** 0 to 10. */
  readonly score: number
  readonly topic: Topic
  /** Why it was picked, shown to the reader. */
  readonly reason: string
}
