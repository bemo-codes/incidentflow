import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import Signal from './Signal'

export default function Empty({ analytics, list }) {
  return <section className="empty panel center" role="status">
    <Signal timeline/>
    <h2>{analytics?'No incident data yet':list?'No incidents yet.':'Your incident workspace is ready.'}</h2>
    <p>{analytics?'Severity, status and resolution breakdowns will appear after you create an incident.':'Create your first incident to start tracking service issues and resolutions.'}</p>
    <Link className="button primary" to="/incidents?create=1"><Plus/>Create your first incident</Link>
  </section>
}
