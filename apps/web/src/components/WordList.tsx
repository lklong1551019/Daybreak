import { addWord, removeWord } from '@daybreak/domain'
import { type FormEvent, useId, useState } from 'react'

interface WordListProps {
  readonly label: string
  readonly words: readonly string[]
  readonly onChange: (change: (words: readonly string[]) => string[]) => void
}

/** Words the reader can add and remove. */
export function WordList({ label, words, onChange }: WordListProps) {
  const [text, setText] = useState('')
  const id = useId()
  const add = (event: FormEvent) => {
    event.preventDefault()
    if (text.trim() === '') return
    onChange((list) => addWord(list, text))
    setText('')
  }
  return (
    <div className="stack">
      <ul className="row">
        {words.map((word) => (
          <li key={word} className="chip">
            {word}
            <button
              type="button"
              aria-label={`Bỏ ${word}`}
              onClick={() => onChange((list) => removeWord(list, word))}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <form className="form" onSubmit={add}>
        <label htmlFor={id}>{label}</label>
        <div className="row">
          <input
            id={id}
            className="field"
            type="text"
            maxLength={60}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <button className="button">Thêm</button>
        </div>
      </form>
    </div>
  )
}
