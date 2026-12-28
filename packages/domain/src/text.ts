/** Lower case, one Unicode form, single spaces: two spellings of the same words compare equal. */
export function normalize(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim()
}

/** The words of a text, without punctuation. */
export function words(text: string): string[] {
  return normalize(text).match(/[\p{L}\p{N}]+/gu) ?? []
}

/** Whole words only: "AI" is in "AI mới" but not in "tai nạn". */
export function mentions(text: string, phrase: string): boolean {
  const wanted = words(phrase)
  if (wanted.length === 0) return false
  return ` ${words(text).join(' ')} `.includes(` ${wanted.join(' ')} `)
}

/** At most three, so that a hostile title cannot make the search slow. */
const endLabels = /(?:\s(?:\[[^[\]]*\]|\((?:updated?|video|gallery|pdf)\))){1,3}$/i

/** Drops labels papers put after a title, such as "[Video]". "(Update: it's live)" is news and stays. */
export function withoutLabels(title: string): string {
  return title.replace(endLabels, '')
}

/** Cuts at a word boundary and marks the cut. The result is never longer than `limit`. */
export function shorten(text: string, limit: number): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= limit) return clean
  const room = clean.slice(0, limit - 3)
  const lastSpace = room.lastIndexOf(' ')
  const cut = lastSpace > 0 ? room.slice(0, lastSpace) : room.replace(/[\uD800-\uDBFF]$/, '')
  return `${cut.replace(/[\s.,;:]+$/, '')}...`
}

/** Adds a word to a list of words, once. */
export function addWord(list: readonly string[], text: string): string[] {
  const word = text.replace(/\s+/g, ' ').trim()
  const isListed = list.some((listed) => normalize(listed) === normalize(word))
  return word === '' || isListed ? [...list] : [...list, word]
}

export const removeWord = (list: readonly string[], word: string): string[] =>
  list.filter((listed) => listed !== word)
