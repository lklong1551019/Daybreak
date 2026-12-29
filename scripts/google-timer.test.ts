import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, test } from 'vitest'

const script = readFileSync(new URL('google-timer.js', import.meta.url), 'utf8')

/** Runs one function of the script against stand-ins for Google's services. */
function run(
  name: 'install' | 'startMorning',
  { token = 'temp' as string | null, refuse = false } = {},
) {
  const calls: { url: string; options: Record<string, unknown> }[] = []
  const timers: unknown[][] = [['left from an earlier install']]
  const newTrigger = (handler: string) => {
    const steps: unknown[] = [handler]
    const step = (value?: unknown) => (value !== undefined && steps.push(value), builder)
    const builder = {
      timeBased: step,
      inTimezone: step,
      everyDays: step,
      atHour: step,
      nearMinute: step,
      create: () => timers.push(steps),
    }
    return builder
  }
  const google = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => token }) },
    UrlFetchApp: {
      fetch(url: string, options: Record<string, unknown>) {
        if (refuse) throw new Error('returned code 401')
        calls.push({ url, options })
      },
    },
    ScriptApp: {
      getProjectTriggers: () => [...timers],
      deleteTrigger: (timer: unknown[]) => timers.splice(timers.indexOf(timer), 1),
      newTrigger,
    },
  }
  let error: string | undefined
  try {
    runInNewContext(`${script}\n${name}()`, google)
  } catch (thrown) {
    error = (thrown as Error).message
  }
  return { calls, timers, error }
}

describe('the timer on Google', () => {
  test('starts the morning job on main', () => {
    const { calls } = run('startMorning', { token: ' temp\n' })
    expect(calls).toHaveLength(1)
    expect(calls[0]!.url).toMatch(/\/Daybreak\/actions\/workflows\/morning\.yml\/dispatches$/)
    expect(calls[0]!.options).toMatchObject({
      method: 'post',
      headers: { Authorization: 'Bearer temp' },
      payload: '{"ref":"main"}',
    })
  })

  test('sets one timer for each hour, in place of the old ones', () => {
    const { calls, timers } = run('install')
    expect(calls).toHaveLength(1)
    expect(timers).toEqual(
      [6, 7, 8].map((hour) => ['startMorning', 'Asia/Ho_Chi_Minh', 1, hour, 5]),
    )
  })

  test('changes no timer when the token is missing or refused', () => {
    for (const problem of [{ token: null }, { refuse: true }]) {
      const { timers, error } = run('install', problem)
      expect(error).toMatch(/GITHUB_TOKEN|401/)
      expect(timers).toHaveLength(1)
    }
  })
})
