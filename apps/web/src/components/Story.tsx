import { addLink, type Day, type EditionItem, markOf, removeLink } from '@daybreak/domain'
import { usePaper } from '../model/context.ts'
import { useToast } from '../model/toast.ts'
import { formatTime, topicNames } from './format.ts'
import { Picture } from './Picture.tsx'

interface StoryProps {
  readonly day: Day
  readonly item: EditionItem
}

/** The first story of an edition, with everything about it. */
export function LeadStory({ day, item }: StoryProps) {
  const { readClass } = useMark(day, item)
  return (
    <article className={`lead ${readClass}`}>
      <Picture url={item.imageUrl} keepsPlace />
      <p className="row">
        <span className="tag strong">Tin đầu trang</span>
        <span className="tag">{topicNames[item.topic]}</span>
      </p>
      <h2>
        <OriginalLink day={day} item={item} className="headline" />
      </h2>
      <p className="summary">{item.summary}</p>
      <div>
        <Origin day={day} item={item} />
        {item.reason && <p className="small soft">{item.reason}.</p>}
      </div>
      <div className="row">
        <OriginalLink day={day} item={item} className="button primary">
          Mở bài gốc
        </OriginalLink>
        <LaterButton day={day} item={item} />
        <LessButton item={item} />
      </div>
    </article>
  )
}

/** The first story of a topic: a large picture and the summary. */
export function MainStory({ day, item }: StoryProps) {
  const { readClass } = useMark(day, item)
  return (
    <article className={`story main ${readClass}`}>
      <Picture url={item.imageUrl} keepsPlace />
      <div className="text">
        <h3>
          <OriginalLink day={day} item={item} className="headline" />
        </h3>
        <p>{item.summary}</p>
        <StoryFoot day={day} item={item} />
      </div>
    </article>
  )
}

/** Any other story: its title, with a small picture beside it. */
export function ShortStory({ day, item }: StoryProps) {
  const { readClass } = useMark(day, item)
  return (
    <article className={`story short ${readClass}`}>
      <div className="text">
        <h3>
          <OriginalLink day={day} item={item} className="headline" />
        </h3>
        <StoryFoot day={day} item={item} />
      </div>
      <Picture url={item.imageUrl} />
    </article>
  )
}

function StoryFoot({ day, item }: StoryProps) {
  return (
    <div className="foot">
      <Origin day={day} item={item} />
      <Bookmark day={day} item={item} />
    </div>
  )
}

function useMark(day: Day, item: EditionItem) {
  const [{ reading }, paper] = usePaper()
  const showToast = useToast()
  const mark = markOf(reading, day, item.id)
  const isRead = mark?.read ?? false
  const isLater = mark?.later ?? false
  const setLater = (later: boolean) => void paper.mark({ day, id: item.id, later })
  return {
    isRead,
    isLater,
    readClass: isRead ? 'is-read' : '',
    setRead: () => void (isRead || paper.mark({ day, id: item.id, read: true })),
    toggleLater: () => {
      setLater(!isLater)
      showToast(isLater ? 'Đã bỏ khỏi Đọc sau' : 'Đã lưu vào Đọc sau', () => setLater(isLater))
    },
  }
}

function OriginalLink({
  day,
  item,
  className,
  children = item.title,
}: StoryProps & { className: string; children?: string }) {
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

function LaterButton({ day, item }: StoryProps) {
  const { isLater, toggleLater } = useMark(day, item)
  return (
    <button type="button" className="button" aria-pressed={isLater} onClick={toggleLater}>
      <BookmarkIcon />
      {isLater ? 'Đã lưu' : 'Đọc sau'}
    </button>
  )
}

function Bookmark({ day, item }: StoryProps) {
  const { isLater, toggleLater } = useMark(day, item)
  return (
    <button
      type="button"
      className="bookmark"
      aria-label={`Đọc sau: ${item.title}`}
      aria-pressed={isLater}
      onClick={toggleLater}
    >
      <BookmarkIcon />
    </button>
  )
}

const BookmarkIcon = () => (
  <svg className="bookmark-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 3.5h12v17l-6-4.3-6 4.3Z" />
  </svg>
)

/** Leaves the story for the job to learn from, like a pasted link. */
function LessButton({ item }: { item: EditionItem }) {
  const [{ inbox }, paper] = usePaper()
  const showToast = useToast()
  const { url, title } = item
  const isLess = inbox.some((link) => link.url === url && link.want === 'less')
  const setLess = (less: boolean) =>
    void paper.changeInbox((links) =>
      less ? addLink(links, { url, title, want: 'less' }) : removeLink(links, url),
    )
  const toggle = () => {
    setLess(!isLess)
    showToast(isLess ? 'Giữ tin kiểu này như cũ' : 'Từ sáng mai sẽ bớt tin kiểu này', () =>
      setLess(isLess),
    )
  }
  return (
    <button type="button" className="button" aria-pressed={isLess} onClick={toggle}>
      {isLess ? 'Sẽ bớt từ sáng mai' : 'Bớt tin kiểu này'}
    </button>
  )
}

/** Which papers ran it, and when. */
function Origin({ day, item }: StoryProps) {
  const { isRead } = useMark(day, item)
  return (
    <p className="small soft">
      {item.sourceName}, {formatTime(item.publishedAt)}
      {isRead && ', đã đọc'}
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
