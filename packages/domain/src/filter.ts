import type { Article } from './article.ts'
import { type Day, dayOf } from './day.ts'
import type { Taste } from './settings.ts'
import { mentions } from './text.ts'

export function publishedOn(articles: readonly Article[], day: Day): Article[] {
  return articles.filter((article) => dayOf(article.publishedAt) === day)
}

/** Drops hidden topics and hidden keywords. Costs nothing, so it runs before anything that does. */
export function withoutHidden(articles: readonly Article[], taste: Taste): Article[] {
  return articles.filter((article) => {
    if (taste.topics[article.topic] <= 0) return false
    const text = `${article.title} ${article.description}`
    return !taste.hiddenKeywords.some((keyword) => mentions(text, keyword))
  })
}
