import { addLink, type Day, type EditionItem, markOf, removeLink } from '@daybreak/domain'
import { usePaper } from '../model/context.ts'
import { formatTime, topicNames } from './format.ts'
import { Picture } from './Picture.tsx'

interface StoryProps {
  readonly day: Day
  readonly item: EditionItem
}

/** The first story of an edition, with its whole summary. */
export function LeadStory({ day, item }: StoryProps) {
  const { className } = useMark(day, item)
  return (
    <article className={`lead ${className}`}>
      <Picture url={item.imageUrl} />
      <p className="label">{topicNames[item.topic]}</p>
      <h2>
        <OriginalLink day={day} item={item} />
      </h2>
      <p className="summary">{item.summary}</p>
      <Origin item={item} />
      {item.reason && <p className="small soft">{item.reason}.</p>}
      <div className="row">
        <OriginalLink day={day} item={item} className="button primary">
          Mở bài gốc
        </OriginalLink>
        <LaterButton day={day} item={item} className="button" />
        <LessButton item={item} className="button" />
      </div>
    </article>
  )
}

/** A story in a list, with a small picture beside it. */
export function LineStory({ day, item }: StoryProps) {
  const { className } = useMark(day, item)
  return (
    <article className={`line ${className}`}>
      <div className="text">
        <StoryText day={day} item={item} />
      </div>
      <Picture url={item.imageUrl} />
    </article>
  )
}

/** A story in a column, with its picture on top and its topic, since columns mix topics. */
export function CardStory({ day, item }: StoryProps) {
  const { className } = useMark(day, item)
  return (
    <article className={`card ${className}`}>
      <Picture url={item.imageUrl} />
      <p className="label">{topicNames[item.topic]}</p>
      <StoryText day={day} item={item} />
    </article>
  )
}

function StoryText({ day, item }: StoryProps) {
  return (
    <>
      <h3>
        <OriginalLink day={day} item={item} />
      </h3>
      <p className="soft">{item.summary}</p>
      <Origin item={item} />
      <div className="actions">
        <LaterButton day={day} item={item} className="button plain" />
        <LessButton item={item} className="button plain" />
      </div>
    </>
  )
}

function useMark(day: Day, item: EditionItem) {
  const [{ reading }, paper] = usePaper()
  const mark = markOf(reading, day, item.id)
  return {
    className: mark?.read ? 'is-read' : '',
    isLater: mark?.later ?? false,
    setRead: () => void (mark?.read || paper.mark({ day, id: item.id, read: true })),
    setLater: (later: boolean) => void paper.mark({ day, id: item.id, later }),
  }
}

function OriginalLink({
  day,
  item,
  className,
  children = item.title,
}: StoryProps & { className?: string; children?: string }) {
  const { setRead } = useMark(day, item)
  return (
    <a
      className={className}
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={setRead}
      onAuxClick={setRead}
    >
      {children}
    </a>
  )
}

function LaterButton({ day, item, className }: StoryProps & { className: string }) {
  const { isLater, setLater } = useMark(day, item)
  return (
    <button
      type="button"
      className={className}
      aria-pressed={isLater}
      onClick={() => setLater(!isLater)}
    >
      {isLater ? 'Đã để đọc sau' : 'Đọc sau'}
    </button>
  )
}

/** Leaves the story for the job to learn from, like a pasted link. */
function LessButton({ item, className }: { item: EditionItem; className: string }) {
  const [{ inbox }, paper] = usePaper()
  const { url, title } = item
  const isLess = inbox.some((link) => link.url === url && link.want === 'less')
  return (
    <button
      type="button"
      className={className}
      aria-pressed={isLess}
      onClick={() =>
        void paper.changeInbox((links) =>
          isLess ? removeLink(links, url) : addLink(links, { url, title, want: 'less' }),
        )
      }
    >
      {isLess ? 'Sẽ bớt tin kiểu này' : 'Bớt tin kiểu này'}
    </button>
  )
}

/** Which papers ran it, and when. */
function Origin({ item }: { item: EditionItem }) {
  return (
    <p className="small soft">
      {item.sourceName}, {formatTime(item.publishedAt)}
      {item.alsoIn.map(({ sourceName, url }) => (
        <span key={url}>
          {' - '}
          <a href={url} target="_blank" rel="noopener noreferrer">
            cũng có trên {sourceName}
          </a>
        </span>
      ))}
    </p>
  )
}
