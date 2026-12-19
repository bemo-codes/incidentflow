import { createContext, useContext } from 'react'
import { useResource } from '../hooks/useResource'

export const Stats = createContext(null)
export function useStats() {
  const shared = useContext(Stats)
  const local = useResource(shared ? null : '/incidents/stats')
  return shared || local
}
