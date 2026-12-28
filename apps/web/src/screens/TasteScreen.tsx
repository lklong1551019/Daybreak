import {
  addLink,
  learn,
  openSuggestions,
  removeLink,
  type Suggestion,
  type TasteLink,
  topics,
  waitingLinks,
  type Want,
  webAddress,
} from '@daybreak/domain'
import { type FormEvent, useState } from 'react'
import { topicNames } from '../components/format.ts'
import { WordList } from '../components/WordList.tsx'
import { usePaper } from '../model/context.ts'

export function TasteScreen() {
  const [{ taste, inbox, suggestions }, paper] = usePaper()
  const waiting = waitingLinks(inbox, suggestions)
  const wordLists = [
    ['likes', 'Muốn đọc nhiều hơn', 'Thêm điều bạn thích'],
    ['dislikes', 'Muốn đọc ít hơn', 'Thêm điều bạn muốn bớt'],
  ] as const
  return (
    <>
      <header className="title">
        <h1>Gu của tôi</h1>
        <p>
          Dán một bài để dạy gu. Link được đọc trong lần chạy 6 giờ sáng kế tiếp, rồi bạn xác nhận
          phần đoán được ở đây.
        </p>
      </header>
      <main className="section">
        <LinkForm />
        {openSuggestions(inbox, suggestions).map((suggestion) => (
          <SuggestionCard key={suggestion.url} suggestion={suggestion} />
        ))}
        {waiting.length > 0 && (
          <section className="section">
            <h2>Đang chờ đọc</h2>
            <ul>
              {waiting.map((link) => (
                <WaitingLink key={link.url} link={link} />
              ))}
            </ul>
          </section>
        )}
        <TopicLevels />
        {wordLists.map(([list, title, label]) => (
          <section key={list} className="section">
            <h2>{title}</h2>
            <WordList
              label={label}
              words={taste[list]}
              onChange={(change) =>
                void paper.changeTaste((current) => ({ ...current, [list]: change(current[list]) }))
              }
            />
          </section>
        ))}
      </main>
    </>
  )
}

function LinkForm() {
  const [, paper] = usePaper()
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')

  const add = (want: Want) => {
    const url = webAddress(text)
    if (url === undefined) {
      setMessage('Đây chưa phải là một link. Link bắt đầu bằng https://')
      return
    }
    void paper.changeInbox((links) => addLink(links, { url, want }))
    setText('')
    setMessage('Đã thêm. Sáng mai bạn sẽ thấy phần đoán được ở đây.')
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    add('more')
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <label htmlFor="link">Link bài viết</label>
      <div className="row">
        <input
          id="link"
          className="field"
          type="url"
          placeholder="https://"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button className="button primary">Thích kiểu này</button>
        <button type="button" className="button" onClick={() => add('less')}>
          Bớt kiểu này
        </button>
      </div>
      <p className="small soft" role="status">
        {message}
      </p>
    </form>
  )
}

/** What the job guessed from one link. Wrong guesses are unticked before saving. */
function SuggestionCard({ suggestion }: { suggestion: Suggestion }) {
  const [, paper] = usePaper()
  const { url, want, title, phrases } = suggestion
  const [wrong, setWrong] = useState<readonly string[]>([])
  const right = phrases.filter((phrase) => !wrong.includes(phrase))
  const close = () => void paper.changeInbox((links) => removeLink(links, url))
  const save = () => {
    void paper.changeTaste((taste) => learn(taste, want, right))
    close()
  }
  return (
    <section className="card suggestion">
      <h2>{want === 'more' ? 'Có vẻ bạn thích' : 'Có vẻ bạn muốn bớt'}</h2>
      <p className="soft">
        Đoán từ{' '}
        <a href={url} target="_blank" rel="noopener noreferrer">
          {title}
        </a>
      </p>
      {phrases.length === 0 ? (
        <p>Trang này không đọc được hoặc có quá ít chữ để đoán.</p>
      ) : (
        <div className="row">
          {phrases.map((phrase) => (
            <label key={phrase} className="chip">
              <input
                type="checkbox"
                checked={!wrong.includes(phrase)}
                onChange={() =>
                  setWrong((list) =>
                    list.includes(phrase)
                      ? list.filter((other) => other !== phrase)
                      : [...list, phrase],
                  )
                }
              />
              {phrase}
            </label>
          ))}
        </div>
      )}
      <div className="row">
        {phrases.length > 0 && (
          <button
            type="button"
            className="button primary"
            disabled={right.length === 0}
            onClick={save}
          >
            Lưu vào gu
          </button>
        )}
        <button type="button" className="button" onClick={close}>
          Bỏ qua
        </button>
      </div>
    </section>
  )
}

function WaitingLink({ link: { url, title, want } }: { link: TasteLink }) {
  const [, paper] = usePaper()
  return (
    <li className="line">
      <div className="text">
        <span className="address">{title ?? url}</span>
        <span className="small soft">{want === 'more' ? 'Thích kiểu này' : 'Bớt kiểu này'}</span>
      </div>
      <button
        type="button"
        className="button plain"
        aria-label={`Bỏ ${title ?? url}`}
        onClick={() => void paper.changeInbox((links) => removeLink(links, url))}
      >
        Bỏ
      </button>
    </li>
  )
}

const levels = [
  { weight: 0, name: 'Ẩn' },
  { weight: 1, name: 'Ít' },
  { weight: 2, name: 'Vừa' },
  { weight: 3, name: 'Nhiều' },
] as const

/** Weights between two levels, such as the default 0.5, show as the nearest visible one. */
const levelOf = (weight: number) => (weight <= 0 ? 0 : Math.max(1, Math.round(weight)))

function TopicLevels() {
  const [{ taste }, paper] = usePaper()
  return (
    <section className="section">
      <h2>Chủ đề</h2>
      <div>
        {topics.map((topic) => (
          <fieldset key={topic} className="level">
            <legend>{topicNames[topic]}</legend>
            {levels.map(({ weight, name }) => (
              <label key={weight} className="chip">
                <input
                  type="radio"
                  name={topic}
                  checked={levelOf(taste.topics[topic]) === weight}
                  onChange={() =>
                    void paper.changeTaste((current) => ({
                      ...current,
                      topics: { ...current.topics, [topic]: weight },
                    }))
                  }
                />
                {name}
              </label>
            ))}
          </fieldset>
        ))}
      </div>
    </section>
  )
}
