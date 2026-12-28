import { type Day, startOfDay, type Topic } from '@daybreak/domain'

const timeZone = 'Asia/Ho_Chi_Minh'
const longDay = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'full', timeZone })
const weekday = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', timeZone })
const clock = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone })
const money = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const decimal = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export const formatDay = (day: Day): string => capitalized(longDay.format(startOfDay(day)))
export const formatWeekday = (day: Day): string => capitalized(weekday.format(startOfDay(day)))
export const formatTime = (instant: Date): string => clock.format(instant)
export const formatUsd = (amount: number): string => `${money.format(amount)} USD`

export function formatTokens(count: number): string {
  if (count >= 1_000_000) return `${decimal.format(count / 1_000_000)}M`
  return count >= 1000 ? `${Math.round(count / 1000)}K` : String(count)
}

export const topicNames: Readonly<Record<Topic, string>> = {
  android: 'Android',
  tech: 'AI và công nghệ',
  politics: 'Chính trị trong nước',
  world: 'Thế giới',
  science: 'Khoa học',
  other: 'Tin khác',
}
