import { useState } from 'react'
import { Dialog } from '../common/Controls'
import { api } from '../../services/api'

export default function DeleteDialog({ item, close, deleted }) {
  const [busy, wait] = useState(false)
  const [error, report] = useState('')
  async function remove() {
    if (busy) return
    wait(true)
    try {
      await api('/incidents/'+item._id, 'DELETE')
      deleted()
    } catch (e) { report(e.message); wait(false) }
  }
  return <Dialog title="Delete incident?" close={() => !busy && close()}>
    <p>Permanently delete {item.incidentId} · {item.title} and its history?</p>
    {error && <p role="alert">{error}</p>}
    <button disabled={busy} className="danger" onClick={remove}>Confirm deletion</button>
  </Dialog>
}
