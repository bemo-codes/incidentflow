import { X, CircleDot, ScanSearch, Eye, CircleCheck, Signal } from 'lucide-react'
import { useEffect, useRef } from 'react'

export function Badge({ value }) {
  const Icon = { Open:CircleDot, Investigating:ScanSearch, Monitoring:Eye, Resolved:CircleCheck }[value] || Signal
  return <span className={'badge '+value}><Icon aria-hidden="true"/>{value}</span>
}

export function Dialog({ title, close, children, drawer }) {
  const ref = useRef(null)
  useEffect(() => {
    const modal = ref.current
    const trigger = document.activeElement?.closest('details')?.querySelector('summary') || document.activeElement
    modal.showModal()
    modal.querySelector('input:not([type=radio])')?.focus()
    return () => {
      modal.close()
      if (trigger?.isConnected) trigger.focus()
      else document.getElementById('content')?.focus()
    }
  }, [])
  return <dialog className={drawer?"drawer":undefined} ref={ref} aria-label={title} onCancel={event => { event.preventDefault(); close() }}>
    <div className="row spread"><h2>{title}</h2><button className="icon" aria-label="Close" onClick={close}><X/></button></div>
    {children}
  </dialog>
}

export function Field({ label, ...props }) {
  return <label>{label}<input {...props}/></label>
}
