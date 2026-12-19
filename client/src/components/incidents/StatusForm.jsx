import { useState } from 'react'
import { statuses } from '../../utils/incidents'
import { api } from '../../services/api'

export function transition(from, status, text) {
  if (!statuses.includes(status) || status === from || (from === 'Resolved' && status !== 'Open')) throw Error('Choose another valid status.')
  if (status !== 'Resolved') return { status }
  const resolutionNotes = text.trim()
  if (!resolutionNotes || resolutionNotes.length > 2000) throw Error('Enter resolution notes (1–2000 characters).')
  return { status, resolutionNotes }
}

export default function StatusForm({ item, refresh, conflict }) {
  const options = item.status === 'Resolved' ? ['Open'] : statuses.filter(s => s !== item.status)
  const [status, select] = useState(options[0])
  const [notes, write] = useState('')
  const [busy, wait] = useState(false)
  const [error, report] = useState('')
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    wait(true)
    try {
      await api('/incidents/'+item._id,'PATCH',transition(item.status,status,notes))
      refresh()
    } catch (e) {
      if (e.status === 409) conflict()
      else report(e.message)
    } finally { wait(false) }
  }
  return <form className="panel" onSubmit={submit}>
    <h2>{item.status==='Resolved'?'Reopen incident':'Change status'}</h2>
    {item.status==='Resolved' && <p>Reopening returns this incident to Open. Previous notes stay in the history.</p>}
    <label>New status<select value={status} onChange={event => select(event.target.value)}>
      {options.map(s => <option key={s}>{s}</option>)}
    </select></label>
    {status === 'Resolved' && <label>Resolution notes<textarea rows="4" placeholder="Explain what fixed the issue" required maxLength={2000} value={notes} onChange={event => write(event.target.value)}/></label>}
    {error && <p role="alert">{error}</p>}
    <button className="primary" disabled={busy}>{item.status === 'Resolved'?'Reopen':status==='Resolved'?'Resolve incident':'Update status'}</button>
  </form>
}
