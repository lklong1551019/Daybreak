import { composeDigest, type DigestStyle, type Edition } from '@daybreak/domain'
import { MessageRefusedError, type Messenger } from './ports.ts'

const styles: readonly DigestStyle[] = ['full', 'titles', 'link']

/** Sends the digest, with fewer words each time it is refused. Returns the style that got through. */
export async function sendDigest(
  messenger: Messenger,
  edition: Edition,
  webUrl?: string,
): Promise<DigestStyle> {
  let sent = 0
  let refusal: MessageRefusedError | undefined
  for (const style of styles) {
    // With part of the digest already delivered, repeating its items would only be noise.
    if (sent > 0 && style !== 'link') continue
    const messages = composeDigest(edition, {
      style,
      messageLimit: messenger.messageLimit,
      ...(webUrl === undefined ? {} : { webUrl }),
    })
    try {
      for (const message of messages) {
        await messenger.send(message)
        sent += 1
      }
      return style
    } catch (error) {
      if (!(error instanceof MessageRefusedError)) throw error
      refusal = error
    }
  }
  throw refusal!
}
