import { UnreadableFileError } from '@daybreak/contracts'
import {
  DriveClient,
  DriveEditions,
  DriveError,
  jobFiles,
  readerFiles,
} from '@daybreak/store-drive'
import type { Library } from '../model/library.ts'
import type { Problem } from '../model/paper.ts'
import { SignInError } from '../model/session.ts'

/** The reader's own Drive, seen as a library. */
export function driveLibrary(auth: { accessToken(): Promise<string> }): Library {
  const fresh: typeof fetch = (input, init) =>
    fetch(input, { ...init, cache: 'no-store', credentials: 'omit' })
  const drive = new DriveClient(auth, 'main', fresh)
  return { editions: new DriveEditions(drive), ...jobFiles(drive), ...readerFiles(drive) }
}

export function problemOf(error: unknown): Problem {
  if (error instanceof SignInError) return 'signedOut'
  if (error instanceof DriveError && error.status === 401) return 'signedOut'
  if (error instanceof UnreadableFileError) return 'unreadable'
  // What fetch throws when no answer came back.
  if (error instanceof TypeError) return 'offline'
  if (error instanceof DOMException && error.name === 'TimeoutError') return 'offline'
  return 'failed'
}
