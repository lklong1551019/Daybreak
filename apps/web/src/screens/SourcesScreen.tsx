import {
  addFeed,
  feedAddress,
  isAdded,
  removeSource,
  setSectionEnabled,
  setSourceEnabled,
  type Source,
  type SourceReport,
  type Topic,
  topics,
} from '@daybreak/domain'
import { type FormEvent, useState } from 'react'
import { topicNames } from '../components/format.ts'
import { WordList } from '../components/WordList.tsx'
import { usePaper } from '../model/context.ts'

export function SourcesScreen() {
  const [{ sources, taste }, paper] = usePaper()
  const added = sources.filter(isAdded)
  return (
    <>
      <header className="title">
        <h1>Nguồn tin</h1>
        <p>Bật tắt từng nguồn và từng mục. Thay đổi có hiệu lực từ lần chạy 6 giờ sáng kế tiếp.</p>
      </header>
      <main className="section">
        <AddFeedForm />
        <section>
          {sources
            .filter((source) => !isAdded(source))
            .map((source) => (
              <SourceRow key={source.id} source={source} />
            ))}
        </section>
        {added.length > 0 && (
          <section className="section">
            <h2>Nguồn bạn thêm</h2>
            <div>
              {added.map((source) => (
                <SourceRow key={source.id} source={source} />
              ))}
            </div>
          </section>
        )}
        <section className="section">
          <h2>Từ khóa luôn ẩn</h2>
          <p className="soft">Tin có một trong các từ này ở tiêu đề hoặc mô tả sẽ bị bỏ.</p>
          <WordList
            label="Thêm từ khóa"
            words={taste.hiddenKeywords}
            onChange={(change) =>
              void paper.changeTaste((current) => ({
                ...current,
                hiddenKeywords: change(current.hiddenKeywords),
              }))
            }
          />
        </section>
      </main>
    </>
  )
}

function AddFeedForm() {
  const [, paper] = usePaper()
  const [text, setText] = useState('')
  const [topic, setTopic] = useState<Topic>('tech')
  const [message, setMessage] = useState('')

  const add = (event: FormEvent) => {
    event.preventDefault()
    const address = feedAddress(text)
    if (address === undefined) {
      setMessage('Link RSS phải bắt đầu bằng https://')
      return
    }
    void paper.changeSources((sources) => addFeed(sources, address, topic))
    setText('')
    setMessage('Đã thêm. Nguồn được đọc thử trong lần chạy 6 giờ sáng kế tiếp.')
  }

  return (
    <form className="form" onSubmit={add} noValidate>
      <label htmlFor="feed">Thêm nguồn bằng link RSS</label>
      <div className="row">
        <input
          id="feed"
          className="field"
          type="url"
          placeholder="https://"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <select
          className="field"
          aria-label="Chủ đề"
          value={topic}
          onChange={(event) => setTopic(event.target.value as Topic)}
        >
          {topics.map((value) => (
            <option key={value} value={value}>
              {topicNames[value]}
            </option>
          ))}
        </select>
        <button className="button">Thêm nguồn</button>
      </div>
      <p className="small soft" role="status">
        {message}
      </p>
    </form>
  )
}

function SourceRow({ source }: { source: Source }) {
  const [{ state }, paper] = usePaper()
  const { id, name, enabled, sections } = source
  const report = state.report?.sources.find((entry) => entry.id === id)
  return (
    <div className="source">
      <input
        type="checkbox"
        role="switch"
        className="switch"
        aria-label={name}
        checked={enabled}
        onChange={() => void paper.changeSources((list) => setSourceEnabled(list, id, !enabled))}
      />
      <div className="stack">
        <strong>{name}</strong>
        {sections.length > 1 && (
          <div className="row">
            {sections.map((section) => (
              <label key={section.id} className="chip">
                <input
                  type="checkbox"
                  disabled={!enabled}
                  checked={section.enabled}
                  onChange={() =>
                    void paper.changeSources((list) =>
                      setSectionEnabled(list, id, section.id, !section.enabled),
                    )
                  }
                />
                {section.name}
              </label>
            ))}
          </div>
        )}
      </div>
      <div className="status small soft">
        <span className={enabled && report?.complete === false ? 'warning' : undefined}>
          {enabled ? describe(report) : 'Đang tắt'}
        </span>
        {isAdded(source) && (
          <button
            type="button"
            className="button plain"
            aria-label={`Bỏ ${name}`}
            onClick={() => void paper.changeSources((list) => removeSource(list, id))}
          >
            Bỏ nguồn này
          </button>
        )}
      </div>
    </div>
  )
}

function describe(report: SourceReport | undefined): string {
  if (!report) return 'Chưa có trong lần chạy gần nhất'
  if (report.complete) return `${report.articles} tin trong số gần nhất`
  return report.articles === 0
    ? 'Lần gần nhất không đọc được'
    : `${report.articles} tin, có thể thiếu`
}
