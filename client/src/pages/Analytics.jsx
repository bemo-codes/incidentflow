import { useStats } from '../context/Stats'
import { Feedback } from '../components/common/Feedback'
import Empty from '../components/common/Empty'
import { Donut, share } from '../components/charts/Distributions'
import { severities } from '../utils/incidents'

export default function Analytics() {
  const stats = useStats()
  return <>
    <div><h1>Analytics</h1><p>All incidents in your workspace</p></div>
    <Feedback resource={stats}>{data => data.total === 0 ? <Empty analytics/> : <>
      <section className="panel stack">
        <div className="row spread"><h2>Resolution progress</h2><small>{data.total} total incidents</small></div>
        <div className="row spread">
          <div><strong className="percentage">{share(data.resolved,data.total)}</strong><p>{data.resolved} resolved</p></div>
          <div><strong className="percentage">{share(data.active,data.total)}</strong><p>{data.active} active</p></div>
        </div>
        <div className="track progress" aria-hidden="true">
          <span className="Resolved" style={{flex:data.resolved}} title={data.resolved+' resolved'}/>
          <span className="Open" style={{flex:data.active}} title={data.active+' active'}/>
        </div>
        <p>{data.activeCritical} of {data.active} active incidents are critical.</p>
      </section>
      <div className="breakdowns">
        <section className="panel stack">
          <h2>Severity breakdown</h2>
          {severities.slice().reverse().map(name => {
            const count = data.bySeverity[name]
            const percent = share(count,data.total)
            return <div key={name} className={'bar '+name} title={name+' · '+count+' of '+data.total}>
              <div className="row spread"><span>{name}</span><strong>{count} · {percent}</strong></div>
              <div className="track"><span style={{width:100*count/data.total+'%'}}/></div>
            </div>
          })}
          <div className="row spread"><span>All critical</span><strong>{data.bySeverity.Critical}</strong></div>
        </section>
        <section className="panel stack"><h2>Status breakdown</h2>
          <Donut counts={data.byStatus} total={data.total} detailed/>
        </section>
      </div>
    </>}</Feedback>
  </>
}
