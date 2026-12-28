/** How one source did in the morning run. */
export interface SourceReport {
  readonly id: string
  /** Articles of the news day, before hiding and grouping. */
  readonly articles: number
  /** False when a section failed, or may have left out part of the day. */
  readonly complete: boolean
}

/** What the apps show about the last run that printed an edition. */
export interface RunReport {
  readonly startedAt: Date
  readonly finishedAt: Date
  readonly sources: readonly SourceReport[]
}
