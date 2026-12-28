import {
  type Day,
  type Edition,
  makeEdition,
  rankByRules,
  selectBest,
  type Story,
  type Taste,
} from '@daybreak/domain'

/** Picks the best stories and lays out the morning's edition. */
export function buildEdition(
  stories: readonly Story[],
  taste: Taste,
  days: { readonly day: Day; readonly newsDay: Day },
  createdAt: Date,
): Edition {
  return makeEdition(days.day, days.newsDay, createdAt, selectBest(rankByRules(stories, taste)))
}
