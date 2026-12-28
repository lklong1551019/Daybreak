import { UnreadableFileError } from '@daybreak/contracts'
import { DriveError } from '@daybreak/store-drive'
import { expect, test } from 'vitest'
import { SignInError } from '../model/session.ts'
import { problemOf } from './driveLibrary.ts'

test('names each failure in words the reader can act on', () => {
  expect(problemOf(new SignInError('expired'))).toBe('signedOut')
  expect(problemOf(new DriveError('read', 401))).toBe('signedOut')
  expect(problemOf(new UnreadableFileError('taste', 'version'))).toBe('unreadable')
  expect(problemOf(new TypeError('Failed to fetch'))).toBe('offline')
  expect(problemOf(new DOMException('', 'TimeoutError'))).toBe('offline')
  expect(problemOf(new DriveError('read', 500))).toBe('failed')
})
