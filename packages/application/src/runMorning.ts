import { addDays, dayOf } from '@daybreak/domain'
import { buildEdition } from './buildEdition.ts'
import { collectNews } from './collectNews.ts'
import type {
  Clock,
  EditionStore,
  FeedReader,
  JobStateStore,
  Log,
  Messenger,
  SettingsStore,
} from './ports.ts'
import { purgeOldData } from './purgeOldData.ts'
import { sendDigest } from './sendDigest.ts'

export interface MorningPorts {
  readonly clock: Clock
  readonly readers: readonly FeedReader[]
  readonly settings: SettingsStore
  readonly editions: EditionStore
  readonly state: JobStateStore
  readonly messenger: Messenger
  readonly log: Log
}

/** Nothing to print: every source failed, or the day was empty. The next run tries again. */
export class NoNewsError extends Error {
  constructor() {
    super('no news collected')
    this.name = 'NoNewsError'
  }
}

/** The morning job. Once a day's digest is out, a second run only cleans up. */
export async function runMorning(ports: MorningPorts, webUrl?: string): Promise<void> {
  const today = dayOf(ports.clock.now())
  const { digestDay } = await ports.state.load()
  if (digestDay === today) ports.log.info(`digest for ${today} already sent`)
  else await publish(ports, today, webUrl)

  const purged = await purgeOldData(ports.editions, today)
  ports.log.info(`deleted ${purged.length} old day(s)`)
}

async function publish(ports: MorningPorts, today: string, webUrl?: string): Promise<void> {
  const { clock, readers, editions, state, messenger, log } = ports
  const settings = await ports.settings.load()
  const newsDay = addDays(today, -1)

  const news = await collectNews(readers, settings, newsDay)
  for (const problem of news.problems) log.warn(problem)
  log.info(`${news.articleCount} articles from ${newsDay}, ${news.stories.length} stories kept`)
  if (news.stories.length === 0) throw new NoNewsError()

  const edition = buildEdition(news.stories, settings.taste, { day: today, newsDay }, clock.now())
  await editions.save(edition)
  log.info(`saved edition ${today} with ${edition.items.length} items`)

  // Saved after sending: a crash in between repeats a digest rather than losing it.
  const style = await sendDigest(messenger, edition, webUrl)
  await state.save({ digestDay: today })
  log.info(`digest sent (${style})`)
}
