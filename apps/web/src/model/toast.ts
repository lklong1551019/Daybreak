import { createContext, useContext } from 'react'

/** Says what just happened, with a way back. */
export type ShowToast = (text: string, undo: () => void) => void

export const ToastContext = createContext<ShowToast>(() => {})
export const useToast = () => useContext(ToastContext)
