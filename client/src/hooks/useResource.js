import { useContext, useEffect, useState } from 'react'
import { Session } from '../context/Session'
import { api } from '../services/api'

function read(path, signal) {
  return api(path, 'GET', undefined, signal)
}

export function useResource(path, load = read) {
  const { version } = useContext(Session)
  const [attempt, retry] = useState(0)
  const [result, set] = useState({})
  const key = JSON.stringify([path, version, attempt])
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    load(path, controller.signal).then(
      data => set({ key, data, updated: new Date() }),
      error => { if (!controller.signal.aborted) set({ key, error }) }
    )
    return () => controller.abort()
  }, [key, path, load])
  return { ...(!path ? {} : key === result.key ? result : { loading: true }), reload: () => retry(n => n+1) }
}
