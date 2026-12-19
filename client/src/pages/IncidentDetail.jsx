import { useContext } from 'react'
import { useLocation } from 'react-router-dom'
import { Stats } from '../context/Stats'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useResource } from '../hooks/useResource'
import { Feedback } from '../components/common/Feedback'
import { Badge } from '../components/common/Controls'
import Timeline from '../components/incidents/Timeline'
import StatusForm from '../components/incidents/StatusForm'
import IncidentForm from '../components/incidents/IncidentForm'
import DeleteDialog from '../components/incidents/DeleteDialog'

export default function IncidentDetail() {
  const { id } = useParams()
  return <Record key={id} id={id}/>
}

function Record({ id }) {
  const resource = useResource('/incidents/'+encodeURIComponent(id))
  const navigate = useNavigate()
  const [modal, open] = useState('')
  const stats = useContext(Stats)
  const location = useLocation()
  const [notice, announce] = useState(location.state?.notice || '')
  function refresh(message) {
    announce(message)
    stats?.reload()
    resource.reload()
  }
  const conflict = () => refresh('Record changed. Review the latest details before retrying.')
  const close = () => open('')
  return <>
    <Link to="/incidents">← All incidents</Link>
    {notice && <div className="toast row spread" role="status">{notice}
      <button onClick={() => announce('')}>Dismiss</button></div>}
    <Feedback resource={resource}>{({incident:item}) => <>
      <div className="split">
        <div className="stack">
          <section className="stack panel">
            <code>{item.incidentId}</code><h1>{item.title}</h1>
            <p className="prose">{item.description}</p>
            {item.resolutionNotes && <div className="resolution"><h3>Resolution</h3><p className="prose">{item.resolutionNotes}</p></div>}
          </section>
          <Timeline history={item.history}/>
        </div>
        <aside className="stack">
          <section className="panel stack">
            <h2>Incident details</h2>
            <dl className="facts">
              <div><dt>Severity</dt><dd><Badge value={item.severity}/></dd></div>
              <div><dt>Status</dt><dd><Badge value={item.status}/></dd></div>
              <div><dt>Service</dt><dd>{item.service}</dd></div>
              {[['Created',item.createdAt],['Updated',item.updatedAt],['Resolved',item.resolvedAt]].map(([label,date]) =>
                date && <div key={label}><dt>{label}</dt><dd><time dateTime={date}>{new Date(date).toLocaleString()}</time></dd></div>)}
            </dl>
            <div className="row"><button onClick={() => open({item})}>Edit</button>
              <button className="danger" onClick={() => open('delete')}>Delete</button></div>
          </section>
          <StatusForm item={item} refresh={() => refresh('Status updated.')} conflict={conflict}/>
        </aside>
      </div>
      {modal === 'delete' && <DeleteDialog item={item} close={close} deleted={() => { stats?.reload(); navigate('/incidents',{replace:true,state:{notice:'Incident deleted.'}}) }}/>}
    </>}</Feedback>
    {modal.item && <IncidentForm item={modal.item} close={close}
      saved={() => { close(); refresh('Changes saved.') }} conflict={conflict}/>}
  </>
}
