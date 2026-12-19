import { createContext, useEffect, useState } from 'react'
import { api, cancelPrivate, demoMode, leaveDemo } from '../services/api'

export const Session = createContext({})
export function SessionProvider({ children }) {
  const [user, signIn] = useState()
  const [error, report] = useState('')
  const [attempt, retry] = useState(0)
  const [version, bump] = useState(0)
  function clear() {
    cancelPrivate()
    signIn(null)
    report('')
  }
  useEffect(() => {
    const controller = new AbortController()
    window.addEventListener('expired', clear)
    api('/auth/me', 'GET', undefined, controller.signal).then(({ user }) => signIn(user)).catch(e => {
      if (controller.signal.aborted) return
      if (e.status === 401) signIn(null)
      else report(e.message)
    })
    return () => {
      controller.abort()
      window.removeEventListener('expired', clear)
    }
  }, [attempt])
  async function logout() {
    if (demoMode) return leaveDemo()
    try {
      await api('/auth/logout', 'POST', {})
      clear()
    } catch (e) { report(e.message) }
  }
  if (user === undefined) return error ? <div role="alert">{error}
    <button onClick={() => { report(''); retry(attempt+1) }}>Retry</button></div> : <div className="loading" role="status"><img width="44" src="/incidentflow.svg" alt="IncidentFlow"/>Restoring session…</div>
  return <Session.Provider value={{ user, signIn, logout, version, refresh: () => bump(n => n+1) }}>
    {error && <div role="alert">{error}</div>}{children}
  </Session.Provider>
}
