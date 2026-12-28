import { type Day, type Edition, layOut, readingMinutes } from '@daybreak/domain'
import { formatDay, topicNames } from '../components/format.ts'
import { CardStory, LeadStory, LineStory } from '../components/Story.tsx'
import { usePaper } from '../model/context.ts'
import { routes } from '../model/routes.ts'

const topicsBesideLead = 2

/** Today's paper, or the newest there is. */
export function TodayScreen() {
  const [{ editions, today }] = usePaper()
  const newest = editions[0]
  if (!newest) {
    return (
      <Masthead day={today} detail="Chưa có số báo nào. Số đầu tiên ra sau lần chạy 6 giờ sáng." />
    )
  }
  return (
    <>
      {newest.day !== today && (
        <p className="notice">Số báo hôm nay chưa ra. Đây là số mới nhất đang có.</p>
      )}
      <EditionPage edition={newest} />
    </>
  )
}

export function DayScreen({ day }: { day: Day }) {
  const [{ editions }] = usePaper()
  const edition = editions.find((kept) => kept.day === day)
  if (edition) return <EditionPage edition={edition} />
  return <Masthead day={day} detail="Số báo này không còn. Tin chỉ được giữ 7 ngày." />
}

function EditionPage({ edition }: { edition: Edition }) {
  const { day, items } = edition
  const { lead, groups } = layOut(edition)
  const beside = groups.slice(0, topicsBesideLead)
  const below = groups.slice(topicsBesideLead)
  return (
    <>
      <Masthead
        day={day}
        detail={`${items.length} tin được chọn, đọc hết trong ${readingMinutes(edition)} phút`}
      />
      <main className="section">
        <div className="front">
          {lead && <LeadStory day={day} item={lead} />}
          <div className="side">
            {beside.map((group) => (
              <section key={group.topic}>
                <h2 className="topic">{topicNames[group.topic]}</h2>
                {group.items.map((item) => (
                  <LineStory key={item.id} day={day} item={item} />
                ))}
              </section>
            ))}
          </div>
        </div>
        {below.length > 0 && (
          <section className="columns" aria-label="Tin khác">
            {below.flatMap(({ items }) =>
              items.map((item) => <CardStory key={item.id} day={day} item={item} />),
            )}
          </section>
        )}
      </main>
      <p className="end">
        Hết số báo. <a href={routes.week}>Xem 7 ngày qua</a>
      </p>
    </>
  )
}

function Masthead({ day, detail }: { day: Day; detail: string }) {
  return (
    <header className="masthead">
      <h1>Bản Tin Sáng</h1>
      <p className="soft">
        {formatDay(day)}
        <br />
        {detail}
      </p>
    </header>
  )
}
