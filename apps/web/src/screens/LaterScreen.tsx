import { savedItems } from '@daybreak/domain'
import { ShortStory } from '../components/Story.tsx'
import { usePaper } from '../model/context.ts'

export function LaterScreen() {
  const [{ editions, reading }] = usePaper()
  const saved = savedItems(editions, reading)
  return (
    <>
      <header className="title">
        <h1>Đọc sau</h1>
        <p>Tin để dành cũng hết hạn sau 7 ngày, cùng với số báo của nó.</p>
      </header>
      <main>
        {saved.length === 0 && <p>Chưa có tin nào. Bấm dấu trang ở một tin để để dành.</p>}
        <div className="stories saved">
          {saved.map(({ day, item }) => (
            <ShortStory key={`${day} ${item.id}`} day={day} item={item} />
          ))}
        </div>
      </main>
    </>
  )
}
