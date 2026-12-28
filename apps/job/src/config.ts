import type { GoogleCredentials } from '@daybreak/store-drive'
import type { ZaloConfig } from '@daybreak/notify-zalo'

type Env = Readonly<Record<string, string | undefined>>

export class MissingSettingError extends Error {
  constructor(name: string) {
    super(`${name} is not set; see docs/SETUP.md`)
    this.name = 'MissingSettingError'
  }
}

export function required(env: Env, name: string): string {
  const value = env[name]?.trim()
  if (!value) throw new MissingSettingError(name)
  return value
}

export const googleCredentials = (env: Env): GoogleCredentials => ({
  clientId: required(env, 'GOOGLE_CLIENT_ID'),
  clientSecret: required(env, 'GOOGLE_CLIENT_SECRET'),
  refreshToken: required(env, 'GOOGLE_REFRESH_TOKEN'),
})

export const zaloConfig = (env: Env): ZaloConfig => ({
  botToken: required(env, 'ZALO_BOT_TOKEN'),
  chatId: required(env, 'ZALO_CHAT_ID'),
})

/** Address of the web app; unset until there is one. */
export const webUrl = (env: Env): string | undefined => env['WEB_URL']?.trim() || undefined
