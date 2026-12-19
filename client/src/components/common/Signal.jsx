export default function Signal({ timeline = false }) {
  if (timeline) return <svg className="timeline-art" viewBox="0 0 320 112" fill="none" aria-hidden="true">
    <path d="M16 58H304M64 28V92M160 10V102M256 28V92" stroke="var(--edge)" strokeDasharray="3 4"/>
    <path d="M16 58H112L128 40 143 82 160 18 176 69 188 58H304" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round"/>
    {[64,256].map(x => <g key={x}><circle cx={x} cy="58" r="11" fill="var(--panel)" stroke="var(--violet)"/><circle cx={x} cy="58" r="4" fill="var(--violet)"/></g>)}
  </svg>
  const paths = ['M12 166H88L156 98H252L320 166H530','M80 260H214L308 166H374L470 70H548','M98 30L234 166H330L428 264H548','M8 208H120L162 166H240L252 144 268 198 286 122 300 166H556']
  return <svg className="network" aria-hidden="true" viewBox="0 0 560 310" fill="none">
    {paths.map((d,i) => <g key={d} stroke={i%2?'#22d3ee':'#a78bfa'}>
      <path d={d} opacity={i===3?.75:.32} strokeWidth={i===3?2:1}/>
      <path d={d} className="signal" pathLength="100" strokeWidth="3" strokeLinecap="round" style={{animationDelay:i*.45+'s'}}/>
    </g>)}
    {[[88,166],[196,98],[190,260],[372,166],[470,70],[456,264]].map(([x,y],i) =>
      <g key={x} transform={'translate('+x+' '+y+')'} stroke={i%2?'#a78bfa':'#22d3ee'}>
        <circle r="37" fill="#101b29" strokeDasharray="2 5" opacity=".65"/>
        {[0,12].map(offset => <g key={offset} transform={'translate(-18 '+(offset-11)+')'}>
          <rect width="36" height="10" rx="3" fill="#152537"/><path d="M5 5h3m3 0h2m11 0h7"/>
        </g>)}
      </g>)}
  </svg>
}
