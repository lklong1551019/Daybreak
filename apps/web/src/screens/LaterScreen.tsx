import { savedItems } from '@daybreak/domain'
import { LineStory } from '../components/Story.tsx'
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
        {saved.length === 0 && <p>Chưa có tin nào. Bấm "Đọc sau" ở một tin để để dành.</p>}
        {saved.map(({ day, item }) => (
          <LineStory key={`${day} ${item.id}`} day={day} item={item} />
        ))}
      </main>
    </>
  )
}
