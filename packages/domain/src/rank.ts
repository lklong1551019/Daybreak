import type { RankedStory, Story } from './article.ts'
import type { Taste } from './settings.ts'
import { mentions } from './text.ts'

const pointsPerTopicWeight = 2
const pointsPerLike = 1.5
const countedLikes = 2
const pointsPerDislike = 3
const pointsWhenSeveralPapers = 1.5
const maxScore = 10

/** Ranks with rules alone. Used when there is no LLM, or when it is out of tokens. */
export function rankByRules(stories: readonly Story[], taste: Taste): RankedStory[] {
  return stories.map((story) => {
    const { article, alsoIn } = story
    const text = `${article.title} ${article.description}`
    const liked = taste.likes.filter((like) => mentions(text, like))
    const disliked = taste.dislikes.filter((dislike) => mentions(text, dislike))
    const score =
      taste.topics[article.topic] * pointsPerTopicWeight +
      Math.min(liked.length, countedLikes) * pointsPerLike +
      (alsoIn.length > 0 ? pointsWhenSeveralPapers : 0) -
      Math.min(disliked.length, 1) * pointsPerDislike
    return {
      ...story,
      topic: article.topic,
      score: Math.min(Math.max(score, 0), maxScore),
      reason: reasonFor(liked, alsoIn.length),
    }
  })
}

function reasonFor(liked: readonly string[], otherPapers: number): string {
  if (liked.length > 0) return `Có nhắc tới ${liked.slice(0, countedLikes).join(', ')}`
  if (otherPapers > 0) return 'Nhiều báo cùng đưa'
  return 'Thuộc chủ đề bạn theo dõi'
}

export interface SelectionLimits {
  readonly total: number
  /** Keeps one busy topic from filling the whole edition. */
  readonly perTopic: number
}

export const editionLimits: SelectionLimits = { total: 12, perTopic: 4 }

/** The best stories first; between equals, the newest. */
export function selectBest(
  stories: readonly RankedStory[],
  { total, perTopic }: SelectionLimits = editionLimits,
): RankedStory[] {
  const taken = new Map<string, number>()
  const best: RankedStory[] = []
  for (const story of [...stories].sort(bestFirst)) {
    if (best.length === total) break
    const count = taken.get(story.topic) ?? 0
    if (count >= perTopic) continue
    taken.set(story.topic, count + 1)
    best.push(story)
  }
  return best
}

const bestFirst = (a: RankedStory, b: RankedStory) =>
  b.score - a.score || b.article.publishedAt.getTime() - a.article.publishedAt.getTime()
