import { openSuggestions, savedItems } from '@daybreak/domain'
import { useEffect, useSyncExternalStore } from 'react'
import { ToastArea } from './components/Toast.tsx'
import { PaperContext, usePaper } from './model/context.ts'
import type { Paper, Problem } from './model/paper.ts'
import { type Route, routes, type Screen, useRoute } from './model/routes.ts'
import type { Session } from './model/session.ts'
import { DayScreen, TodayScreen } from './screens/EditionScreen.tsx'
import { LaterScreen } from './screens/LaterScreen.tsx'
import { SignInButton, SignInScreen } from './screens/SignInScreen.tsx'
import { SourcesScreen } from './screens/SourcesScreen.tsx'
import { TasteScreen } from './screens/TasteScreen.tsx'
import { UsageScreen } from './screens/UsageScreen.tsx'
import { WeekScreen } from './screens/WeekScreen.tsx'

const screenNames: Readonly<Record<Screen, string>> = {
  today: 'Hôm nay',
  week: '7 ngày qua',
  later: 'Đọc sau',
  taste: 'Gu của tôi',
  sources: 'Nguồn tin',
  usage: 'Token',
}

const lookEveryMillis = 10 * 60_000

interface AppProps {
  readonly paper: Paper
  readonly session: Session
}

export function App({ paper, session }: AppProps) {
  const signIn = useSyncExternalStore(session.subscribe, session.get)
  const { status } = useSyncExternalStore(paper.subscribe, paper.get)

  useEffect(() => {
    if (signIn !== 'signedIn') return
    void paper.load()
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void paper.loadIfDue()
    }, lookEveryMillis)
    return () => clearInterval(timer)
  }, [paper, signIn])

  useEffect(() => {
    const onReturn = () => {
      if (document.visibilityState === 'visible') void paper.reloadIfStale()
    }
    const onLeave = (event: BeforeUnloadEvent) => {
      if (paper.get().hasUnsaved) event.preventDefault()
    }
    document.addEventListener('visibilitychange', onReturn)
    window.addEventListener('beforeunload', onLeave)
    return () => {
      document.removeEventListener('visibilitychange', onReturn)
      window.removeEventListener('beforeunload', onLeave)
    }
  }, [paper])

  // What was loaded stays readable after the hour is over.
  const canShow = signIn === 'signedIn' || (signIn === 'expired' && status !== 'empty')
  return (
    <div className="page">
      {canShow ? (
        <PaperContext value={paper}>
          <ToastArea>
            <PaperPage session={session} isExpired={signIn === 'expired'} />
          </ToastArea>
        </PaperContext>
      ) : (
        <SignInScreen session={session} state={signIn} />
      )}
    </div>
  )
}

function PaperPage({ session, isExpired }: { session: Session; isExpired: boolean }) {
  const [view, paper] = usePaper()
  const route = useRoute()
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would take for a clean-up.
    window.scrollTo(0, 0)
  }, [route.screen])
  // Reloading keeps the page; only the first load has nothing to show.
  const isFirstLoad = view.status !== 'ready' && view.editions.length === 0
  return (
    <>
      <Navigation route={route} session={session} />
      {isExpired ? (
        <div className="notice">
          <span>
            Phiên Google đã hết sau một giờ. Trang vẫn đọc được, thay đổi mới chờ được lưu.
          </span>
          <SignInButton session={session} label="Tiếp tục" />
        </div>
      ) : (
        view.problem && (
          <ProblemNotice
            problem={view.problem}
            hasUnsaved={view.hasUnsaved}
            onRetry={() => void (view.hasUnsaved && !isFirstLoad ? paper.save() : paper.load())}
          />
        )
      )}
      {isFirstLoad ? (
        !view.problem && <p role="status">Đang lấy số báo từ Google Drive...</p>
      ) : (
        <CurrentScreen route={route} />
      )}
    </>
  )
}

function Navigation({ route, session }: { route: Route; session: Session }) {
  const [{ editions, reading, inbox, suggestions }] = usePaper()
  const counts: Partial<Record<Screen, number>> = {
    later: savedItems(editions, reading).length,
    taste: openSuggestions(inbox, suggestions).length,
  }
  return (
    <nav className="nav" aria-label="Chính">
      <ul>
        {Object.entries(screenNames).map(([screen, name]) => (
          <li key={screen}>
            <a
              href={routes[screen as Screen]}
              aria-current={route.screen === screen ? 'page' : undefined}
            >
              {name}
              <Count of={counts[screen as Screen]} />
            </a>
          </li>
        ))}
      </ul>
      <button type="button" className="button plain" onClick={() => session.signOut()}>
        Đăng xuất
      </button>
    </nav>
  )
}

/** Drawn anew for each number, so that it pops. */
const Count = ({ of = 0 }: { of?: number | undefined }) =>
  of > 0 && (
    <>
      {' '}
      <span key={of} className="count">
        {of}
      </span>
    </>
  )

function CurrentScreen({ route }: { route: Route }) {
  switch (route.screen) {
    case 'today':
      return <TodayScreen />
    case 'day':
      return <DayScreen day={route.day} />
    case 'week':
      return <WeekScreen />
    case 'later':
      return <LaterScreen />
    case 'taste':
      return <TasteScreen />
    case 'sources':
      return <SourcesScreen />
    case 'usage':
      return <UsageScreen />
  }
}

const problemText: Readonly<Record<Problem, string>> = {
  signedOut: 'Cần đăng nhập lại.',
  offline: 'Không có mạng.',
  unreadable: 'File trên Drive thuộc bản mới hơn. Tải lại trang để lấy bản web mới.',
  failed: 'Google Drive đang có lỗi.',
}

interface ProblemNoticeProps {
  readonly problem: Problem
  readonly hasUnsaved: boolean
  readonly onRetry: () => void
}

function ProblemNotice({ problem, hasUnsaved, onRetry }: ProblemNoticeProps) {
  return (
    <div className="notice" role="alert">
      <span>
        {problemText[problem]} {hasUnsaved && 'Thay đổi gần nhất chưa được lưu.'}
      </span>
      <button type="button" className="button" onClick={onRetry}>
        Thử lại
      </button>
    </div>
  )
}
