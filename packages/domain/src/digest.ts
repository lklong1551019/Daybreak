import { shortDay } from './day.ts'
import type { Edition, EditionItem } from './edition.ts'
import { shorten } from './text.ts'

/** `titles` drops the summaries, `link` drops the news: for when the chat refuses the wording. */
export type DigestStyle = 'full' | 'titles' | 'link'

export interface DigestOptions {
  readonly style: DigestStyle
  /** Longest message the chat service takes. */
  readonly messageLimit: number
  /** Address of the web app, once there is one. */
  readonly webUrl?: string
}

export const digestItemCount = 5
const itemsPerSource = 2
const titleLimit = 150
const summaryLimit = 140

/** The digest as plain-text messages. An item is never split, so no link is ever cut. */
export function composeDigest(edition: Edition, options: DigestOptions): string[] {
  const top = leadItems(edition.items)
  const blocks = [heading(edition, options.style)]
  if (options.style !== 'link') {
    top.forEach((item, index) => blocks.push(itemBlock(item, index + 1, options)))
  }
  if (options.webUrl !== undefined) blocks.push(`Đọc đủ số báo:\n${options.webUrl}`)
  return pack(blocks, options.messageLimit)
}

/** The best items, but no more than two from one paper while others have something. */
function leadItems(items: readonly EditionItem[]): EditionItem[] {
  const taken = new Map<string, number>()
  const varied = items.filter(({ sourceName }) => {
    const count = (taken.get(sourceName) ?? 0) + 1
    taken.set(sourceName, count)
    return count <= itemsPerSource
  })
  const rest = items.filter((item) => !varied.includes(item))
  return [...varied, ...rest].slice(0, digestItemCount)
}

function heading(edition: Edition, style: DigestStyle): string {
  const title = `Tin hôm qua, ${shortDay(edition.newsDay)}`
  return style === 'link' ? `${title}\nSố báo hôm nay đã sẵn sàng.` : title
}

function itemBlock(item: EditionItem, position: number, options: DigestOptions): string {
  const title = `${position}. ${shorten(item.title, titleLimit)}`
  const summary =
    options.style === 'full' ? (item.brief ?? shorten(item.summary, summaryLimit)) : ''
  const block = [title, summary, item.url].filter((line) => line !== '').join('\n')
  // Only an absurdly long address gets here. A cut link opens nothing, so leave it out.
  return block.length <= options.messageLimit ? block : title
}

const separator = '\n\n'

/** Fills each message with as many whole blocks as fit. */
function pack(blocks: readonly string[], limit: number): string[] {
  const messages: string[] = []
  for (const block of blocks) {
    const longer = messages.length === 0 ? block : `${messages.at(-1)}${separator}${block}`
    if (messages.length > 0 && longer.length <= limit) messages[messages.length - 1] = longer
    else messages.push(block)
  }
  return messages
}
