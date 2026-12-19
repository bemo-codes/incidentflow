import { Link } from 'react-router-dom'
import { CircleCheck } from 'lucide-react'
import { useResource } from '../../hooks/useResource'
import { api } from '../../services/api'
import { Feedback } from '../common/Feedback'
import IncidentList from '../incidents/IncidentList'

// Each active status has its own newest-first page. Fetch critical pages
// separately so older critical records cannot be hidden by newer incidents.
export async function loadQueue(key, signal) {
  const { critical, statuses } = JSON.parse(key)
  const filters = critical >= 5 ? ['&severity=Critical'] : critical ? ['&severity=Critical',''] : ['']
  const pages = await Promise.all(filters.flatMap(filter => statuses.map(status =>
    api('/incidents?status='+status+filter+'&sort=newest&limit=5','GET',undefined,signal))))
  const unique = new Map(pages.flatMap(page => page.incidents.map(item => [item._id,item])))
  return [...unique.values()].sort((a,b) =>
    Number(b.severity==='Critical') - Number(a.severity==='Critical') ||
    Date.parse(b.createdAt) - Date.parse(a.createdAt) || b._id.localeCompare(a._id)
  ).slice(0,5)
}

export function useQueue(data) {
  const statuses = data && Object.keys(data.byStatus).filter(status => status !== 'Resolved' && data.byStatus[status])
  return useResource(data?.active ? JSON.stringify({ critical:data.activeCritical, statuses }) : null, loadQueue)
}

export default function Queue({ resource, active }) {
  return <section className="panel flush" id="active">
    <div className="section-head row spread"><h2>Active incidents</h2><small>Critical first · newest first</small></div>
    {active ? <Feedback resource={resource}>{items => items.length ? <IncidentList incidents={items} compact/> :
        <div className="empty" role="status"><p>No active rows returned. Refresh to check for changes.</p>
          <button onClick={resource.reload}>Retry</button></div>}</Feedback> :
      <div className="empty center"><CircleCheck/><h3>No active incidents</h3>
        <Link to="/incidents?status=Resolved">Review resolved incidents</Link></div>}
  </section>
}
