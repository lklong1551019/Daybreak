import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { type ShowToast, ToastContext } from '../model/toast.ts'

const visibleMs = 4000

/** One message at a time, over the bottom of the page. */
export function ToastArea({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ text: string; undo: () => void }>()
  const show = useCallback<ShowToast>((text, undo) => setToast({ text, undo }), [])
  useEffect(() => {
    const timer = setTimeout(() => setToast(undefined), visibleMs)
    return () => clearTimeout(timer)
  }, [toast])
  return (
    <ToastContext value={show}>
      {children}
      <div className="toast-area" role="status">
        {toast && (
          <div className="toast">
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => {
                toast.undo()
                setToast(undefined)
              }}
            >
              Hoàn tác
            </button>
          </div>
        )}
      </div>
    </ToastContext>
  )
}
