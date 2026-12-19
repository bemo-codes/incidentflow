export function Brand() {
  return <strong className="brand"><img src="/incidentflow.svg" alt="" width="32" height="32"/><span>IncidentFlow</span></strong>
}
export function Avatar({ name }) {
  return <span className="avatar" aria-hidden="true">{name.trim().split(/\s+/).slice(0,2).map(word => word[0]).join('').toUpperCase()}</span>
}
