export function Feedback({ resource, children }) {
  if (resource.error) return <div role="alert">{resource.error.message} <button onClick={resource.reload}>Retry</button></div>
  if (resource.loading) return <div className="skeleton" role="status">Loading…</div>
  return children(resource.data)
}
