import type { Fetch } from '../http.ts'

interface Stored {
  name: string
  parents?: string[]
  appProperties: Record<string, string>
  content: string
}

/** Enough of Drive's REST API to run the client against. */
export class FakeDrive {
  readonly files = new Map<string, Stored>()
  readonly requests: string[] = []
  pageSize = 100
  private nextId = 1

  readonly fetch: Fetch = async (input, init) => {
    const url = new URL(String(input))
    const method = init?.method ?? 'GET'
    const id = decodeURIComponent(url.pathname.split('/files/')[1] ?? '')
    this.requests.push(`${method} ${id === '' ? 'files' : id}`)
    if (id === '') return method === 'GET' ? this.list(url) : this.create(init!)
    const file = this.files.get(id)
    if (!file) return new Response('', { status: 404 })
    if (method === 'DELETE') this.files.delete(id)
    if (method === 'PATCH') file.content = String(init!.body)
    return new Response(method === 'DELETE' ? null : file.content, {
      status: method === 'DELETE' ? 204 : 200,
    })
  }

  names(): string[] {
    return [...this.files.values()].map(({ name }) => name)
  }

  private list(url: URL): Response {
    const query = url.searchParams.get('q')!
    const wanted = [...query.matchAll(/key='(.+?)' and value='(.*?)'/g)]
    const matches = [...this.files].filter(([, { appProperties }]) =>
      wanted.every(([, key, value]) => appProperties[key!] === value),
    )
    const start = Number(url.searchParams.get('pageToken') ?? 0)
    const end = start + this.pageSize
    return Response.json({
      files: matches.slice(start, end).map(([id, { appProperties }]) => ({ id, appProperties })),
      ...(end < matches.length ? { nextPageToken: String(end) } : {}),
    })
  }

  private create(init: RequestInit): Response {
    const type = (init.headers as Record<string, string>)['Content-Type']!
    const boundary = /boundary=(.+)/.exec(type)?.[1]
    const parts =
      boundary === undefined
        ? [String(init.body), '']
        : String(init.body)
            .split(`--${boundary}`)
            .slice(1, 3)
            .map((part) => part.split('\r\n\r\n')[1]!.trim())
    const id = `file-${this.nextId++}`
    this.files.set(id, { ...JSON.parse(parts[0]!), content: parts[1]! })
    return Response.json({ id })
  }
}
