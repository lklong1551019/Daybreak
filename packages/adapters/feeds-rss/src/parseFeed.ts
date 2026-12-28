import { decodeHTML } from 'entities'
import { XMLParser } from 'fast-xml-parser'

/** One entry of an RSS or Atom feed, cleaned up but not yet judged. */
export interface FeedEntry {
  readonly title: string
  readonly url: string
  readonly description: string
  readonly publishedAt: Date
  readonly imageUrl?: string
}

export class NotAFeedError extends Error {
  constructor() {
    super('not an RSS or Atom feed')
    this.name = 'NotAFeedError'
  }
}

type Node = Record<string, unknown>

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  textNodeName: '#text',
  // Values stay text: a title such as "2026" is not a number.
  parseTagValue: false,
  isArray: (name) => name === 'item' || name === 'entry' || name === 'link',
})

/** Reads RSS 2.0 and Atom. An entry without a title, link, or date is left out. */
export function parseFeed(xml: string): FeedEntry[] {
  const root = parser.parse(xml) as Node
  const channel = child(child(root, 'rss'), 'channel')
  const feed = child(root, 'feed')
  if (channel) return list(channel['item']).flatMap(rssEntry)
  if (feed) return list(feed['entry']).flatMap(atomEntry)
  throw new NotAFeedError()
}

function rssEntry(item: Node): FeedEntry[] {
  const html = text(item['description'])
  return entry({
    title: text(item['title']),
    url: text(first(item['link'])),
    html,
    date: text(item['pubDate']),
    image:
      attribute(first(item['media:content']), 'url') ??
      attribute(first(item['enclosure']), 'url') ??
      firstImage(html),
  })
}

function atomEntry(item: Node): FeedEntry[] {
  const links = list(item['link'])
  const link = links.find((node) => (attribute(node, 'rel') ?? 'alternate') === 'alternate')
  const html = text(item['summary']) || text(item['content'])
  return entry({
    title: text(item['title']),
    url: attribute(link, 'href') ?? '',
    html,
    date: text(item['published']) || text(item['updated']),
    image: attribute(first(item['media:thumbnail']), 'url') ?? firstImage(html),
  })
}

function entry(raw: {
  title: string
  url: string
  html: string
  date: string
  image: string | undefined
}): FeedEntry[] {
  const title = plainText(raw.title)
  const publishedAt = new Date(raw.date)
  if (title === '' || !isWebAddress(raw.url) || Number.isNaN(publishedAt.getTime())) return []
  return [
    {
      title,
      url: raw.url,
      description: plainText(raw.html),
      publishedAt,
      ...(raw.image !== undefined && isWebAddress(raw.image) ? { imageUrl: raw.image } : {}),
    },
  ]
}

/** Drops tags, then decodes entities: Thanh Niên writes "Hưng Y&ecirc;n" even in its titles. */
export function plainText(html: string): string {
  const withoutTags = html.replace(/<[^<>]*>/g, ' ')
  return decodeHTML(withoutTags)
    .replace(/\s+/g, ' ')
    .replace(/ ([.,;:!?])/g, '$1')
    .trim()
}

function firstImage(html: string): string | undefined {
  const source = /<img\s[^<>]*?src="([^"<>]+)"/i.exec(html)?.[1]
  return source === undefined ? undefined : decodeHTML(source)
}

const isWebAddress = (address: string) => /^https?:\/\//i.test(address) && URL.canParse(address)

function child(node: Node | undefined, name: string): Node | undefined {
  const value = node?.[name]
  return typeof value === 'object' && value !== null ? (value as Node) : undefined
}

const list = (value: unknown): Node[] =>
  value === undefined ? [] : ((Array.isArray(value) ? value : [value]) as Node[])

const first = (value: unknown): unknown => (Array.isArray(value) ? value[0] : value)

/** The text of a tag, whether or not it also has attributes. */
function text(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  const inner = (value as Node | undefined)?.['#text']
  return typeof inner === 'string' ? inner.trim() : ''
}

function attribute(node: unknown, name: string): string | undefined {
  const value = (node as Node | undefined)?.[`@${name}`]
  return typeof value === 'string' ? value : undefined
}
