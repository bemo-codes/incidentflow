import { PieChart, Pie, Tooltip, Sector } from 'recharts'

export const share = (count,total) => (total ? 100*count/total : 0).toFixed(1)+'%'

export function Legend({ counts, total, detailed }) {
  return <div className="chart-key">{Object.entries(counts).map(([name,value]) =>
    <div key={name} className={'row spread '+name}>
      <span><i/>{name}</span><strong>{value}{detailed && ' · '+share(value,total)}</strong>
    </div>)}</div>
}

export function Donut({ counts, total, detailed }) {
  const data = Object.entries(counts).map(([name,value]) => ({ name,value,className:name,fill:'var(--tone)' }))
  const size = detailed ? 208 : 144
  return <div className="row spread">
    <div className="donut">
      <PieChart width={size} height={size} accessibilityLayer={false}>
        <Pie data={data} dataKey="value" innerRadius="69%" outerRadius="96%" stroke="var(--panel)"
          isAnimationActive={false} shape={props => <Sector {...props} className={props.payload.name} fill="var(--tone)"/>}/>
        <Tooltip content={({payload}) => {
          const point = payload?.[0]
          return point && <div className="chart-tip">{point.name} · {point.value} ({share(point.value,total)})</div>
        }}/>
      </PieChart>
      <strong className="donut-total">{total}<small>Incidents</small></strong>
    </div>
    <Legend counts={counts} total={total} detailed={detailed}/>
  </div>
}

export default function Distributions({ stats }) {
  return <section className="panel stack distribution">
    <h2>Severity distribution</h2>
    <Donut counts={stats.bySeverity} total={stats.total}/>
    <h3>By status</h3>
    <div className="track" aria-hidden="true">{Object.entries(stats.byStatus).map(([name,value]) =>
      <span key={name} className={name} style={{flex:value}}/>)}</div>
    <div className="status-key">{Object.entries(stats.byStatus).map(([name,value]) =>
      <span key={name} className={name}><i className="dot"/>{name} · {value}</span>)}</div>
  </section>
}
