import { MessageRefusedError, type Messenger } from '@daybreak/application'

const host = 'https://bot-api.zaloplatforms.com'
const timeoutMillis = 15_000
/** What Zalo answers when a text holds words it will not carry. */
const refusedCode = 423

export interface ZaloConfig {
  readonly botToken: string
  readonly chatId: string
}

interface Reply {
  readonly ok?: boolean
  readonly error_code?: number
  readonly description?: string
  readonly result?: unknown
}

/** A failure that a different wording would not fix: quota, a wrong chat id, an outage. */
export class ZaloError extends Error {
  constructor(detail: string) {
    super(`Zalo: ${detail}`)
    this.name = 'ZaloError'
  }
}

/** Sends plain text through the Zalo Bot API. */
export class ZaloMessenger implements Messenger {
  readonly messageLimit = 2000
  private readonly config: ZaloConfig
  private readonly fetch: typeof globalThis.fetch

  constructor(config: ZaloConfig, fetch: typeof globalThis.fetch = globalThis.fetch) {
    this.config = config
    this.fetch = fetch
  }

  async send(text: string): Promise<void> {
    await call(this.fetch, this.config.botToken, 'sendMessage', {
      chat_id: this.config.chatId,
      text,
    })
  }
}

/** How long Zalo holds a request open while nobody has written. */
const waitSeconds = 30

/** Waits for someone to write to the bot; undefined when nobody does. */
export async function findChatId(
  botToken: string,
  fetch: typeof globalThis.fetch = globalThis.fetch,
): Promise<string | undefined> {
  const result = await call(fetch, botToken, 'getUpdates', { timeout: String(waitSeconds) })
  const update = (Array.isArray(result) ? result.at(-1) : result) as
    { message?: { chat?: { id?: string | number } } } | undefined
  const id = update?.message?.chat?.id
  return id === undefined ? undefined : String(id)
}

/** The token is part of the address, so errors never carry the address or the original cause. */
async function call(
  fetch: typeof globalThis.fetch,
  botToken: string,
  method: string,
  body: object,
): Promise<unknown> {
  let response: Response
  let reply: Reply
  try {
    response = await fetch(`${host}/bot${botToken}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(method === 'getUpdates' ? 2 * waitSeconds * 1000 : timeoutMillis),
    })
    reply = (await response.json().catch(() => ({}))) as Reply
  } catch {
    throw new ZaloError(`${method} got no answer`)
  }
  if (response.ok && reply.ok) return reply.result
  const code = reply.error_code ?? response.status
  const detail = `${method} failed with ${code}`
  if (code === refusedCode) throw new MessageRefusedError(detail)
  throw new ZaloError(detail)
}
