import type { Taste } from './settings.ts'
import { addWord } from './text.ts'

/** Whether the reader wants more news like a link, or less. */
export const wants = ['more', 'less'] as const
export type Want = (typeof wants)[number]

/** A link the reader gave to teach the paper their taste. It stays until they answer the guess. */
export interface TasteLink {
  readonly url: string
  readonly want: Want
  readonly title?: string
}

/** What the job made of a link. */
export interface Suggestion {
  readonly url: string
  readonly want: Want
  readonly title: string
  /** Short interests, such as "Compose performance". Empty when the link says too little. */
  readonly phrases: readonly string[]
}

const isAbout = (link: TasteLink) => (suggestion: Suggestion) =>
  suggestion.url === link.url && suggestion.want === link.want

/** Adds a link, or changes what the reader wants of one already there. */
export const addLink = (links: readonly TasteLink[], link: TasteLink): TasteLink[] => [
  ...removeLink(links, link.url),
  link,
]

export const removeLink = (links: readonly TasteLink[], url: string): TasteLink[] =>
  links.filter((link) => link.url !== url)

/** Links no run has read yet. */
export const waitingLinks = (
  links: readonly TasteLink[],
  suggestions: readonly Suggestion[],
): TasteLink[] => links.filter((link) => !suggestions.some(isAbout(link)))

/** Guesses the reader has not answered yet. */
export const openSuggestions = (
  links: readonly TasteLink[],
  suggestions: readonly Suggestion[],
): Suggestion[] => links.flatMap((link) => suggestions.find(isAbout(link)) ?? [])

/** Adds what the reader agreed to. A phrase leaves the other list, so the two never disagree. */
export function learn(taste: Taste, want: Want, phrases: readonly string[]): Taste {
  const [target, other] =
    want === 'more' ? (['likes', 'dislikes'] as const) : (['dislikes', 'likes'] as const)
  return {
    ...taste,
    [target]: phrases.reduce(addWord, [...taste[target]]),
    [other]: taste[other].filter((word) => addWord(phrases, word).length > phrases.length),
  }
}
