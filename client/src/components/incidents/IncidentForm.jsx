import { useState } from 'react'
import { api } from '../../services/api'
import { fields, severities } from '../../utils/incidents'
import { Dialog, Field } from '../common/Controls'

export default function IncidentForm({ item, close, saved, conflict }) {
  const [description, describe] = useState(item?.description || '')
  const [dirty, change] = useState(false)
  const [busy, wait] = useState(false)
  const [error, report] = useState('')
  function dismiss() {
    if (busy || (dirty && !window.confirm('Discard unsaved changes?'))) return
    const drawer = document.querySelector('dialog.drawer[open]')
    if (drawer?.animate && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      wait(true)
      drawer.animate([{transform:'translateX(0)'},{transform:'translateX(100%)'}],
        {duration:180,easing:'ease-in',fill:'forwards'}).finished.then(close,close)
    } else close()
  }
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    wait(true)
    try {
      const body = fields(Object.fromEntries(new FormData(event.currentTarget)))
      const result = item ? await api('/incidents/'+item._id,'PATCH',body) : await api('/incidents','POST',body)
      saved(result.incident)
    } catch (e) {
      if (e.status === 409 && item) conflict()
      report(e.message)
    } finally { wait(false) }
  }
  return <Dialog drawer title={item?'Edit incident':'New incident'} close={dismiss}>
    <p>{item?'Update the service impact and severity.':'Describe the issue. New incidents start as Open.'}</p>
    <form onSubmit={submit} onChange={() => change(true)}>
      <Field label="Title" name="title" placeholder="Briefly summarize the impact" defaultValue={item?.title} maxLength={150} required/>
      <Field label="Service" name="service" placeholder="Affected component or service" defaultValue={item?.service} maxLength={100} required/>
      <fieldset><legend>Severity</legend>
        {severities.map(s => <label key={s} className={s}>
          <input type="radio" name="severity" value={s} defaultChecked={s===(item?.severity || 'Medium')}/>
          <span><i className="dot"/>{s}</span>
        </label>)}
      </fieldset>
      <label>Description<textarea name="description" rows="7" placeholder="What happened? Include symptoms and affected users."
        value={description} onChange={e => describe(e.target.value)} maxLength={5000} required/>
        <small>{description.length} / 5000</small></label>
      {error && <p role="alert">{error}</p>}
      <footer className="row"><button type="button" onClick={dismiss}>Cancel</button>
      <button className="primary" disabled={busy}>{item?'Save changes':'Create incident'}</button></footer>
    </form>
  </Dialog>
}
