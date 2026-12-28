import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './app.css'
import { driveLibrary, problemOf } from './data/driveLibrary.ts'
import { GoogleSignIn } from './data/googleSignIn.ts'
import { Paper } from './model/paper.ts'
import type { Session } from './model/session.ts'

/** `?demo` shows an invented paper and needs no account. */
async function open(): Promise<{ paper: Paper; session: Session }> {
  if (new URLSearchParams(window.location.search).has('demo')) {
    const { demoLibrary, demoSession } = await import('./data/demo.ts')
    return { paper: new Paper(demoLibrary(new Date()), problemOf), session: demoSession }
  }
  const session = new GoogleSignIn(import.meta.env.VITE_GOOGLE_CLIENT_ID)
  void session.start()
  const paper = new Paper(driveLibrary(session), (error) => {
    const problem = problemOf(error)
    if (problem === 'signedOut') session.expire()
    return problem
  })
  return { paper, session }
}

const { paper, session } = await open()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App paper={paper} session={session} />
  </StrictMode>,
)
