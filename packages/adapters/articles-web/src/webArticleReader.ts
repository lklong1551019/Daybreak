import type { ArticleReader } from '@daybreak/application'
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

  async read(url: string): Promise<string> {
    try {
      const response = await this.fetch(url, { signal: AbortSignal.timeout(timeoutMillis) })
      const isHtml = response.headers.get('content-type')?.includes('text/html')
      if (response.ok && isHtml) return paragraphs(await start(response))
      await response.body?.cancel()
    } catch {
      // A page that does not load only costs its summary some detail.
    }
    return ''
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

const plainText = (html: string) =>
  decodeHTML(html.replace(/<[^<>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
