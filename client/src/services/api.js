// Choose the data source once per page load, before restoring any account session.
export const demoMode = /^\/demo(?:\/|$)/i.test(globalThis.location.pathname)

export async function leaveDemo(restart = false) {
  const { resetDemo } = await import('./demo')
  resetDemo()
  globalThis.location.replace(restart ? '/demo' : '/login')
}

let scope = new AbortController()
export function cancelPrivate() {
  scope.abort()
  scope = new AbortController()
}

export async function api(path, method = 'GET', body, signal) {
  const privateRoute = !path.startsWith('/auth/')
  const request = privateRoute ? AbortSignal.any([scope.signal, ...(signal ? [signal] : [])]) : signal
  if (demoMode) {
    const { demoRequest } = await import('./demo')
    request?.throwIfAborted()
    return demoRequest(path, method, body)
  }
  const response = await fetch('/api'+path, {
    method, signal: request, credentials: 'same-origin',
    headers: method === 'GET' ? {} : { 'X-IncidentFlow': '1', 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  const data = response.status === 204 ? null : await response.json().catch(() => null)
  request?.throwIfAborted()
  if (!response.ok) {
    if (privateRoute && response.status === 401) globalThis.dispatchEvent(new Event('expired'))
    const reason = response.status === 429 ? 'Too many attempts. Try again later.' : data?.error || 'Request failed'
    throw Object.assign(new Error(reason), { status: response.status })
  }
  if (!data && response.status !== 204) throw new Error('Unexpected server response')
  return data
}
