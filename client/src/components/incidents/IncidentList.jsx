import { Link } from 'react-router-dom'
import { ChevronRight, SearchX } from 'lucide-react'
import { Badge } from '../common/Controls'
import Empty from '../common/Empty'

function relative(value) {
  const seconds = (Date.parse(value)-Date.now())/1000
  const [size,unit] = [[86400,'day'],[3600,'hour'],[60,'minute'],[1,'second']].find(([size]) => Math.abs(seconds)>=size) || [1,'second']
  return new Intl.RelativeTimeFormat(undefined,{numeric:'auto',style:'short'}).format(Math.round(seconds/size),unit)
}

export default function IncidentList({ incidents, actions, filtered, compact, reset }) {
  if (!incidents.length) return filtered ? <div className="empty" role="status"><SearchX/>
    <h3>No matching incidents.</h3><button onClick={reset}>Clear filters</button></div> : <Empty list/>
  return <div className={compact?'records compact-list':'records'}>
    {!compact && <div className="columns eyebrow" aria-hidden="true"><span>Incident</span><span>Severity</span><span>Status</span><span>Created</span></div>}
    {incidents.map(item => <article className="incident columns" key={item._id}>
      <div className="subject">
        <Link to={'/incidents/'+item._id}>{item.title}</Link>
        <div><code>{item.incidentId}</code> · {item.service}</div>
      </div>
      <Badge value={item.severity}/><Badge value={item.status}/>
      <time dateTime={item.createdAt} title={new Date(item.createdAt).toLocaleString()}>{relative(item.createdAt)}</time>
      {actions ? actions(item) : <Link aria-label={'Open '+item.incidentId} to={'/incidents/'+item._id} className="button icon"><ChevronRight/></Link>}
    </article>)}
  </div>
}
