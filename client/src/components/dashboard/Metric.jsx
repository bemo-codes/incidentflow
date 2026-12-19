import { Link } from 'react-router-dom'
export default function Metric({ label, value, hint, icon:Icon, tone, to }) {
  const content = <><div><Icon/><span>{label}</span><strong>{value}</strong></div><small>{hint}</small></>
  const className = 'panel metric '+tone
  return to.startsWith('#') ? <a href={to} className={className}>{content}</a> : <Link to={to} className={className}>{content}</Link>
}
