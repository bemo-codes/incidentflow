import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { Layers, Activity, TriangleAlert, CircleCheck } from 'lucide-react'
import { useStats } from '../context/Stats'
import { useResource } from '../hooks/useResource'
import { Feedback } from '../components/common/Feedback'
import Empty from '../components/common/Empty'
import Metric from '../components/dashboard/Metric'
import Queue, { useQueue } from '../components/dashboard/Queue'
import IncidentList from '../components/incidents/IncidentList'

const Distributions = lazy(() => import('../components/charts/Distributions'))

export default function Overview() {
  const stats = useStats()
  const recent = useResource('/incidents?sort=newest&limit=5')
  const queue = useQueue(stats.data)
  const visible = recent.data?.incidents.filter(row => !queue.data?.some(active => active._id === row._id))
  return <>
    <div className="row spread"><h1>Overview</h1><time>{new Date().toLocaleDateString(undefined,{dateStyle:'full'})}</time></div>
    <Feedback resource={stats}>{data => data.total === 0 ? <Empty/> : <>
      <p>{data.active ? data.active+' active incident'+(data.active===1?' requires':'s require')+' attention.' : 'You have no active incidents.'}</p>
      <div className="metrics">
        <Metric label="Total incidents" value={data.total} icon={Layers} tone="Monitoring" hint="All services" to="/incidents"/>
        <Metric label="Active" value={data.active} icon={Activity} tone="Open" hint={data.byStatus.Investigating+' investigating'} to="#active"/>
        <Metric label="Active critical" value={data.activeCritical} icon={TriangleAlert} tone="Critical" hint="Unresolved critical incidents" to="#active"/>
        <Metric label="Resolved" value={data.resolved} icon={CircleCheck} tone="Resolved" hint="View resolutions" to="/incidents?status=Resolved"/>
      </div>
      <div className="split">
        <Queue resource={queue} active={data.active}/>
        <Suspense fallback={<p>Loading charts…</p>}><Distributions stats={data}/></Suspense>
      </div>
    </>}</Feedback>
    {!stats.loading && stats.data?.total !== 0 && !queue.loading && (recent.error || recent.loading || !!visible?.length) &&
      <section className="panel flush">
        <div className="section-head row spread"><h2>Recent incidents</h2><Link to="/incidents">View all</Link></div>
        <Feedback resource={recent}>{() => <IncidentList incidents={visible}/>}</Feedback>
      </section>}
  </>
}
