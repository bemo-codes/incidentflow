import { Badge } from '../common/Controls'

export default function Timeline({ history }) {
  return <section className="panel"><h2>Activity history</h2>
    <ol className="timeline">{history.map(({from,to,at,resolutionNotes},index) =>
      <li key={index} className={to}>
        <time dateTime={at}>{new Date(at).toLocaleString()}</time>
        <div>{from==='Resolved' ? 'Reopened · Resolved → ' : from ? from+' → ' : 'Created · '}<Badge value={to}/></div>
        {resolutionNotes && <p className="prose">{resolutionNotes}</p>}
      </li>)}</ol>
  </section>
}
