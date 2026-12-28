import { type Fetch, send, type Sleep } from './http.ts'

const api = 'https://www.googleapis.com/drive/v3/files'
const uploadApi = 'https://www.googleapis.com/upload/drive/v3/files'
const folderType = 'application/vnd.google-apps.folder'

/** Labels that find a file again, whatever the user renames it to. */
export interface FileTags {
  readonly role: string
  readonly day?: string
}

export interface DriveFile {
  readonly id: string
  readonly day?: string
}

export class DriveError extends Error {
  readonly status: number
  constructor(action: string, status: number) {
    super(`Drive ${action} failed: HTTP ${status}`)
    this.name = 'DriveError'
    this.status = status
  }
}

/** Small JSON files in one Drive folder. `space` keeps test files apart from real ones. */
export class DriveClient {
  private readonly auth: { accessToken(): Promise<string> }
  private readonly space: string
  private readonly fetch: Fetch
  private readonly sleep: Sleep | undefined
  private folder: Promise<string> | undefined

  constructor(
    auth: { accessToken(): Promise<string> },
    space: string,
    fetch: Fetch = globalThis.fetch,
    sleep?: Sleep,
  ) {
    this.auth = auth
    this.space = space
    this.fetch = fetch
    this.sleep = sleep
  }

  /** Files with these tags, oldest first. */
  async find(tags: FileTags): Promise<DriveFile[]> {
    const files: DriveFile[] = []
    let pageToken: string | undefined
    do {
      const query = new URLSearchParams({
        q: [
          ...Object.entries(this.properties(tags)).map(
            ([key, value]) => `appProperties has { key='${key}' and value='${escape(value)}' }`,
          ),
          "'me' in owners",
          'trashed = false',
        ].join(' and '),
        orderBy: 'createdTime',
        pageSize: '100',
        fields: 'nextPageToken,files(id,appProperties)',
        ...(pageToken === undefined ? {} : { pageToken }),
      })
      const response = await this.request('list', `${api}?${query}`)
      const page = (await response.json()) as {
        files?: { id: string; appProperties?: Record<string, string> }[]
        nextPageToken?: string
      }
      for (const { id, appProperties } of page.files ?? []) {
        const day = appProperties?.['daybreakDay']
        files.push(day === undefined ? { id } : { id, day })
      }
      pageToken = page.nextPageToken
    } while (pageToken)
    return files
  }

  async read(id: string): Promise<string> {
    return (await this.request('read', `${api}/${encodeURIComponent(id)}?alt=media`)).text()
  }

  /** Writes over the file with these tags, or creates it. */
  async write(name: string, tags: FileTags, json: string): Promise<void> {
    const [existing] = await this.find(tags)
    if (existing) {
      const url = `${uploadApi}/${encodeURIComponent(existing.id)}?uploadType=media`
      await this.request('update', url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: json,
      })
      return
    }
    const metadata = {
      name,
      mimeType: 'application/json',
      parents: [await this.folderId()],
      appProperties: this.properties(tags),
    }
    const boundary = `daybreak-${crypto.randomUUID()}`
    const part = (body: string) =>
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${body}\r\n`
    await this.request('create', `${uploadApi}?uploadType=multipart`, {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body: `${part(JSON.stringify(metadata))}${part(json)}--${boundary}--`,
    })
  }

  /** Permanent: the file skips the trash. One already gone counts as deleted. */
  async delete(id: string): Promise<void> {
    try {
      await this.request('delete', `${api}/${encodeURIComponent(id)}`, { method: 'DELETE' })
    } catch (error) {
      if (!(error instanceof DriveError && error.status === 404)) throw error
    }
  }

  private folderId(): Promise<string> {
    this.folder ??= this.findOrCreateFolder()
    return this.folder
  }

  private async findOrCreateFolder(): Promise<string> {
    const tags = { role: 'folder' }
    const [existing] = await this.find(tags)
    if (existing) return existing.id
    const response = await this.request('create folder', `${api}?fields=id`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: this.space === 'main' ? 'Daybreak' : `Daybreak (${this.space})`,
        mimeType: folderType,
        appProperties: this.properties(tags),
      }),
    })
    return ((await response.json()) as { id: string }).id
  }

  private properties({ role, day }: FileTags): Record<string, string> {
    return {
      daybreakSpace: this.space,
      daybreakRole: role,
      ...(day === undefined ? {} : { daybreakDay: day }),
    }
  }

  private async request(action: string, url: string, init: RequestInit = {}): Promise<Response> {
    const headers = {
      ...(init.headers as Record<string, string>),
      Authorization: `Bearer ${await this.auth.accessToken()}`,
    }
    const response = await send(this.fetch, url, { ...init, headers }, this.sleep)
    if (!response.ok) throw new DriveError(action, response.status)
    return response
  }
}

const escape = (value: string) => value.replace(/[\\']/g, '\\$&')
