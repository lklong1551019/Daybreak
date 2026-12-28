import { createContext, useContext, useSyncExternalStore } from 'react'
import type { Paper, PaperView } from './paper.ts'

export const PaperContext = createContext<Paper | undefined>(undefined)

/** The paper and what it shows now. Only under the provider in `App`. */
export function usePaper(): [PaperView, Paper] {
  const paper = useContext(PaperContext)
  if (!paper) throw new Error('usePaper needs a PaperContext')
  return [useSyncExternalStore(paper.subscribe, paper.get), paper]
}
