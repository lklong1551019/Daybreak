import { addDays, type Day, dayOf, type Edition } from '@daybreak/domain'
import { buildEdition } from './buildEdition.ts'
import { collectNews } from './collectNews.ts'
import { learnTaste } from './learnTaste.ts'
import { MeteredModel } from './meteredModel.ts'
import type {
  ArticleReader,
  Clock,
  EditionStore,
  FeedReader,
  JobStateStore,
  LanguageModel,
  LinkInbox,
  Log,
  Messenger,
  SettingsStore,
  SuggestionStore,
  UsageLog,
} from './ports.ts'
import { purgeOldData } from './purgeOldData.ts'
import { sendDigest } from './sendDigest.ts'

export interface MorningPorts {
  readonly clock: Clock
  readonly readers: readonly FeedReader[]
  readonly articles: ArticleReader
  /** Optional: the paper comes out without it. */
  readonly model?: LanguageModel | undefined
  readonly usage: UsageLog
  readonly settings: SettingsStore
  readonly editions: EditionStore
  readonly state: JobStateStore
  readonly inbox: LinkInbox
  readonly suggestions: SuggestionStore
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
  const { clock, usage, log } = ports
  const model = ports.model && new MeteredModel(ports.model, usage, clock)
  const { digestDay } = await ports.state.load()
  if (digestDay === today) log.info(`digest for ${today} already sent`)
  else await publish({ ...ports, model }, today, webUrl)

  // After the digest: the paper matters more, and a failure here waits for the next run.
  if (model) {
    await learnTaste({ ...ports, model }).catch((error: unknown) =>
      log.warn(`learning from links: ${error instanceof Error ? error.message : 'unknown error'}`),
    )
  }

  const purged = await purgeOldData(ports.editions, today)
  log.info(`deleted ${purged.length} old day(s)`)
}

/** The same ports, with the model behind its daily limit. */
type PublishPorts = Omit<MorningPorts, 'model'> & { readonly model?: MeteredModel | undefined }

async function publish(ports: PublishPorts, today: Day, webUrl?: string): Promise<void> {
  const { editions, state, messenger, log } = ports
  // Saved but not sent: an earlier run failed at the last step. Do not pay for the edition twice.
  const edition = (await editions.load(today)) ?? (await printEdition(ports, today))

  // Saved after sending: a crash in between repeats a digest rather than losing it.
  const style = await sendDigest(messenger, edition, webUrl)
  await state.save({ ...(await state.load()), digestDay: today })
  log.info(`digest sent (${style})`)
}

async function printEdition(ports: PublishPorts, today: Day): Promise<Edition> {
  const { clock, readers, articles, model, editions, state, log } = ports
  const settings = await ports.settings.load()
  const newsDay = addDays(today, -1)
  const startedAt = clock.now()

  const news = await collectNews(readers, settings, newsDay)
  for (const problem of news.problems) log.warn(problem)
  log.info(`${news.articleCount} articles from ${newsDay}, ${news.stories.length} stories kept`)
  if (news.stories.length === 0) throw new NoNewsError()

  const days = { day: today, newsDay }
  const edition = await buildEdition(news.stories, settings.taste, days, {
    clock,
    articles,
    log,
    model,
  })
  await editions.save(edition)
  const report = { startedAt, finishedAt: clock.now(), sources: news.sources }
  await state.save({ ...(await state.load()), report })
  log.info(`saved edition ${today} with ${edition.items.length} items`)
  return edition
}
