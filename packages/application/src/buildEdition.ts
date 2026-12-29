import {
  type Day,
  type Edition,
  makeEdition,
  type RankedStory,
  rankByRules,
  selectBest,
  type Story,
  type Taste,
} from '@daybreak/domain'
import type { MeteredModel } from './meteredModel.ts'
import type { ArticleReader, Clock, Log } from './ports.ts'
import { rankNews } from './rankNews.ts'
import { summarizeNews } from './summarizeNews.ts'

export interface EditorPorts {
  readonly clock: Clock
  readonly articles: ArticleReader
  readonly log: Log
  /** Without one, the rules choose and the papers' own descriptions are used. */
  readonly model?: MeteredModel | undefined
}

/** Picks the best stories, sums them up, and lays out the morning's edition. */
export async function buildEdition(
  stories: readonly Story[],
  taste: Taste,
  days: { readonly day: Day; readonly newsDay: Day },
  { clock, articles, log, model }: EditorPorts,
): Promise<Edition> {
  const warn = (error: unknown) =>
    log.warn(`language model: ${error instanceof Error ? error.message : 'unknown error'}`)

  let ranked: RankedStory[] | undefined
  if (model) ranked = await rankNews(model, stories, taste).catch((error) => void warn(error))
  const best = selectBest(ranked ?? rankByRules(stories, taste))
  if (!model) return makeEdition(days.day, days.newsDay, clock.now(), best)

  const { summaries, unreadable } = await summarizeNews(model, articles, best, warn)
  log.info(
    `ranked by ${ranked ? 'the model' : 'rules'}, ${summaries.size} summaries, ${unreadable.size} unreadable`,
  )
  // Nobody has checked what an unreadable page says, so it never leads the paper.
  const isReadable = ({ article }: RankedStory) => !unreadable.has(article.id)
  const ordered = [...best.filter(isReadable), ...best.filter((story) => !isReadable(story))]
  return makeEdition(days.day, days.newsDay, clock.now(), ordered, summaries)
}
