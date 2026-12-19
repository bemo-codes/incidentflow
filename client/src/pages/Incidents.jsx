import { useContext } from 'react'
import { Stats } from '../context/Stats'
import { Search, Ellipsis, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { parseQuery, statuses, severities } from '../utils/incidents'
import { useResource } from '../hooks/useResource'
import { Feedback } from '../components/common/Feedback'
import IncidentList from '../components/incidents/IncidentList'
import IncidentForm from '../components/incidents/IncidentForm'
import DeleteDialog from '../components/incidents/DeleteDialog'

export default function Incidents() {
  const stats = useContext(Stats)
  const [params, setParams] = useSearchParams()
  const query = parseQuery(params)
  const navigate = useNavigate()
  const [search, setSearch] = useState(query.search || '')
  const location = useLocation()
  const [notice, announce] = useState(location.state?.notice || '')
  const [edit, setEdit] = useState(null)
  const [remove, setRemove] = useState(null)
  const resource = useResource('/incidents?'+new URLSearchParams(query))
  const pages = resource.data?.pagination.pages
  const create = params.get('create') === '1'

  useEffect(() => setSearch(query.search || ''), [query.search])
  useEffect(() => {
    if (search.trim() === (query.search || '')) return
    const timer = setTimeout(() => update({ search: search.trim() }, true), 300)
    return () => clearTimeout(timer)
  }, [search, params])
  useEffect(() => {
    if (pages !== undefined && query.page > Math.max(1,pages)) update({page:Math.max(1,pages)}, true)
  }, [pages, query.page])

  function update(patch, replace = false) {
    const next = new URLSearchParams({ ...query, page:1, ...patch })
    for (const [key,value] of Object.entries(patch)) if (!value) next.delete(key)
    setParams(next, { replace })
  }
  function close() {
    setEdit(null)
    if (create) update({ page:query.page }, true)
  }
  function reset() { setSearch(''); setParams({}) }
  return <>
    <div className="row"><h1>Incidents</h1>{resource.data && <small>{resource.data.pagination.total} results</small>}</div>
    {notice && <div role="status" className="toast row spread">{notice}
      <button onClick={() => announce('')}>Dismiss</button></div>}
    <div className="toolbar">
      <label>Search<span className="input-icon"><Search/><input type="search" value={search} placeholder="Title, service or ID" maxLength={100} onChange={e => setSearch(e.target.value)}/></span></label>
      {[['status',statuses],['severity',severities],['sort',['newest','oldest']]].map(([key,options]) =>
        <label key={key}>{key[0].toUpperCase()+key.slice(1)}
          <select value={query[key] || ''} onChange={e => update({[key]:e.target.value})}>
            {key !== 'sort' && <option value="">All</option>}
            {options.map(option => <option key={option} value={option}>{option==='newest'?'Newest first':option==='oldest'?'Oldest first':option}</option>)}
          </select>
        </label>)}
      <button onClick={reset}>Reset</button>
    </div>
    <div className="row chips">{['status','severity','search'].filter(key => query[key]).map(key =>
      <button key={key} aria-label={'Remove '+key} onClick={() => {
        if (key==='search') setSearch('')
        update({[key]:''})
      }}>{query[key]}<X/></button>)}</div>
    <section className="panel flush">
      <Feedback resource={resource}>{({ incidents, pagination }) => <>
        <IncidentList incidents={incidents} reset={reset} filtered={query.search || query.status || query.severity}
          actions={item => <details className="actions" onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
          }} onKeyDown={event => {
            if (event.key==='Escape') {
              event.currentTarget.open = false
              event.currentTarget.querySelector('summary').focus()
            }
          }}>
            <summary className="button icon" aria-label={'Actions for '+item.title}><Ellipsis/></summary>
            <div className="panel">
              <button onClick={() => setEdit(item)}>Edit</button>
              <button className="danger" onClick={() => setRemove(item)}>Delete</button>
            </div>
          </details>}/>
        {pages > 1 && <div className="row spread pagination">
          <small>{pagination.total} incidents · Page {query.page} of {Math.max(1,pages)}</small>
          <button disabled={query.page <= 1} onClick={() => update({page:query.page-1})}>Previous</button>
          <button disabled={query.page >= Math.min(10000,pages)} onClick={() => update({page:query.page+1})}>Next</button>
        </div>}
      </>}</Feedback>
    </section>
    {(edit || create) && <IncidentForm item={edit} close={close} conflict={resource.reload}
      saved={item => { stats?.reload(); navigate('/incidents/'+item._id, {replace:create,state:{notice:create?'Incident created.':'Changes saved.'}}) }}/>}
    {remove && <DeleteDialog item={remove} close={() => setRemove(null)}
      deleted={() => { setRemove(null); stats?.reload(); announce('Incident deleted.'); resource.reload() }}/>}
  </>
}
