import { shortDay } from '@daybreak/domain'
import { formatWeekday } from '../components/format.ts'
import { usePaper } from '../model/context.ts'
import { dayRoute } from '../model/routes.ts'

const titlesPerDay = 4

export function WeekScreen() {
  const [{ editions, unreadable }] = usePaper()
  return (
    <>
      <header className="title">
        <h1>7 ngày qua</h1>
        <p>Tin cũ hơn 7 ngày được xóa hẳn khỏi Google Drive.</p>
      </header>
      <main className="section">
        {editions.length === 0 && <p>Chưa có số báo nào.</p>}
        {editions.map(({ day, items }) => (
          <section key={day} className="day">
            <div>
              <h2>
                <a href={dayRoute(day)}>
                  {formatWeekday(day)}, {shortDay(day)}
                </a>
              </h2>
              <p className="small soft">{items.length} tin</p>
            </div>
            <ul>
              {items.slice(0, titlesPerDay).map(({ id, title }) => (
                <li key={id}>{title}</li>
              ))}
              {items.length > titlesPerDay && (
                <li>
                  <a href={dayRoute(day)} className="soft">
                    Xem cả số báo
                  </a>
                </li>
              )}
            </ul>
          </section>
        ))}
        {unreadable.length > 0 && (
          <p className="notice">
            Không đọc được số báo ngày {unreadable.map(shortDay).join(', ')}. Thử tải lại trang.
          </p>
        )}
      </main>
    </>
  )
}
