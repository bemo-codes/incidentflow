import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Command, Plus, SunMoon } from 'lucide-react'
import { Dialog } from '../common/Controls'

export default function Commands({ links, toggle }) {
  const [open, show] = useState(false)
  const [query, search] = useState('')
  const [index, select] = useState(0)
  const navigate = useNavigate()
  function start() {
    search('')
    select(0)
    show(true)
  }
  useEffect(() => {
    function shortcut(event) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return
      if (document.querySelector('dialog[open]')) return
      event.preventDefault()
      start()
    }
    window.addEventListener('keydown',shortcut)
    return () => window.removeEventListener('keydown',shortcut)
  }, [])
  const matches = [...links,['/incidents?create=1',Plus,'New incident'],[null,SunMoon,'Toggle appearance']]
    .filter(([, ,label]) => label.toLowerCase().includes(query.trim().toLowerCase()))
  function run(path) {
    show(false)
    if (path) navigate(path)
    else toggle()
  }
  function keyboard(event) {
    if (!matches.length) return
    if (event.key === 'Enter') run(matches[index][0])
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      select((index + (event.key === 'ArrowDown'?1:-1) + matches.length)%matches.length)
    }
  }
  return <>
    <button className="shortcut quiet" aria-label="Open commands" title="Commands (Ctrl or Cmd + K)" onClick={start}><Command/><kbd>K</kbd></button>
    {open && <Dialog title="Commands" close={() => show(false)}>
      <input role="combobox" aria-label="Search commands" aria-expanded="true" aria-controls="commands"
        aria-activedescendant={matches.length?'command-'+index:undefined} placeholder="Search commands"
        value={query} onChange={e => { search(e.target.value); select(0) }} onKeyDown={keyboard}/>
      <div role="listbox" id="commands" aria-label="Commands">
        {matches.map(([path,Icon,label],i) => <button id={'command-'+i} key={label} role="option"
          tabIndex={-1} aria-selected={i===index} onClick={() => run(path)}><Icon/>{label}</button>)}
      </div>
      {!matches.length && <p role="status">No matching commands.</p>}
    </Dialog>}
  </>
}
