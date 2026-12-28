import { useState } from 'react'
import {
  type Session,
  SignInError,
  type SignInFailure,
  type SignInState,
} from '../model/session.ts'

export const failureText: Readonly<Record<SignInFailure, string>> = {
  cancelled: 'Bạn đã đóng cửa sổ đăng nhập.',
  popupBlocked: 'Trình duyệt chặn cửa sổ đăng nhập. Cho phép popup rồi thử lại.',
  driveNotGranted: 'Cần đánh dấu ô cho phép Google Drive thì mới đọc được số báo.',
  expired: 'Phiên đăng nhập đã hết.',
  failed: 'Google chưa đăng nhập được. Thử lại sau ít phút.',
}

/** Signs in and says in words why it did not work. */
export function SignInButton({ session, label }: { session: Session; label: string }) {
  const [failure, setFailure] = useState<SignInFailure>()
  const signIn = () => {
    setFailure(undefined)
    session.signIn().catch((error: unknown) => {
      setFailure(error instanceof SignInError ? error.failure : 'failed')
    })
  }
  return (
    <>
      <button type="button" className="button primary" onClick={signIn}>
        {label}
      </button>
      {failure && <span role="alert">{failureText[failure]}</span>}
    </>
  )
}

export function SignInScreen({ session, state }: { session: Session; state: SignInState }) {
  return (
    <>
      <header className="masthead">
        <h1>Bản Tin Sáng</h1>
        <p className="soft">Báo riêng của một người đọc</p>
      </header>
      <main className="section">
        <p className="summary">
          Số báo nằm trong Google Drive của bạn. Trang này chỉ xem được file do Daybreak tạo.
        </p>
        <div className="row">
          {state === 'notConfigured' && <p>Bản này chưa có Google client id. Xem docs/SETUP.md.</p>}
          {state === 'loading' && <p role="status">Đang tải phần đăng nhập của Google...</p>}
          {state === 'unavailable' && (
            <p role="alert">Không tải được phần đăng nhập của Google. Kiểm tra mạng rồi tải lại.</p>
          )}
          {(state === 'signedOut' || state === 'expired') && (
            <SignInButton session={session} label="Đăng nhập bằng Google" />
          )}
        </div>
      </main>
    </>
  )
}
