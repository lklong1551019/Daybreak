import { isDay } from '@daybreak/domain'
import { useSyncExternalStore } from 'react'

/** Addresses after the `#`, so that GitHub Pages only ever serves one page. */
export const routes = {
  today: '#/',
  week: '#/7-ngay-qua',
  later: '#/doc-sau',
  taste: '#/gu',
  sources: '#/nguon-tin',
  usage: '#/token',
} as const

export type Screen = keyof typeof routes

export type Route =
  | { readonly screen: Screen }
  /** An edition other than today's. */
  | { readonly screen: 'day'; readonly day: string }

export const dayRoute = (day: string): string => `#/so-bao/${day}`

export function parseRoute(hash: string): Route {
  const day = /^#\/so-bao\/(.+)$/.exec(hash)?.[1]
  if (day !== undefined && isDay(day)) return { screen: 'day', day }
  const known = Object.entries(routes).find(([, address]) => address === hash)
  return { screen: known ? (known[0] as Screen) : 'today' }
}

const subscribe = (listener: () => void) => {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

export const useRoute = (): Route =>
  parseRoute(useSyncExternalStore(subscribe, () => window.location.hash))
