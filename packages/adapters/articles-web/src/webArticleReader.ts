import type { ArticlePage, ArticleReader } from '@daybreak/application'
import { decodeHTML } from 'entities'

const timeoutMillis = 15_000
const maxBytes = 2_000_000
/** Shorter paragraphs are captions, bylines, and menus. */
const shortestParagraph = 60

export class WebArticleReader implements ArticleReader {
  private readonly fetch: typeof globalThis.fetch

  constructor(fetch: typeof globalThis.fetch = globalThis.fetch) {
    this.fetch = fetch
  }

  async read(url: string): Promise<ArticlePage> {
    try {
      const response = await this.fetch(url, { signal: AbortSignal.timeout(timeoutMillis) })
      const isHtml = response.headers.get('content-type')?.includes('text/html')
      if (response.ok && isHtml) {
        const html = await start(response)
        const imageUrl = sharedPicture(html, response.url || url)
        return { text: paragraphs(html), ...(imageUrl === undefined ? {} : { imageUrl }) }
      }
      await response.body?.cancel()
    } catch {
      // A page that does not load only costs its summary some detail.
    }
    return { text: '' }
  }
}

/** The first `maxBytes` of a page, however long it is. */
async function start(response: Response): Promise<string> {
  const decoder = new TextDecoder()
  let html = ''
  let size = 0
  for await (const chunk of response.body ?? []) {
    html += decoder.decode(chunk, { stream: true })
    size += chunk.length
    if (size >= maxBytes) break
  }
  return html
}

/** The text of the `<p>` tags that hold sentences. Splitting stays fast on a broken page. */
export function paragraphs(html: string): string {
  return html
    .split(/<p(?=[\s>])/i)
    .slice(1)
    .map((part) => plainText(`<p${part.split(/<\/p>/i, 1)[0]}`))
    .filter((text) => text.length >= shortestParagraph)
    .join('\n')
}

const pictureNames = ['og:image', 'og:image:secure_url', 'twitter:image']

/** The picture a page names for when it is shared. */
export function sharedPicture(html: string, pageUrl: string): string | undefined {
  for (const part of html.split(/<meta(?=\s)/i).slice(1)) {
    const tag = part.split('>', 1)[0] ?? ''
    if (!pictureNames.includes(attribute(tag, 'property') ?? attribute(tag, 'name') ?? '')) continue
    const address = attribute(tag, 'content')
    if (!address || !URL.canParse(address, pageUrl)) continue
    const { protocol, href } = new URL(address, pageUrl)
    if (protocol === 'https:' || protocol === 'http:') return href
  }
  return undefined
}

function attribute(tag: string, name: string): string | undefined {
  const [, quoted, single] =
    tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i')) ?? []
  const value = quoted ?? single
  return value === undefined ? undefined : decodeHTML(value).trim()
}

const plainText = (html: string) =>
  decodeHTML(html.replace(/<[^<>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
