import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs'

const path = '.env.local'

/** Stores a value in the git-ignored `.env.local`, readable by this user only. */
export function saveToEnvFile(name: string, value: string): void {
  const lines = existsSync(path) ? readFileSync(path, 'utf8').split('\n') : []
  const others = lines.filter((line) => line !== '' && !line.startsWith(`${name}=`))
  writeFileSync(path, [...others, `${name}=${value}`, ''].join('\n'), { mode: 0o600 })
  chmodSync(path, 0o600)
}
