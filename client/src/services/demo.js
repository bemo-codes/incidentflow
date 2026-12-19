// Only the fictional scenario definitions are shared with the server's development seed.
import { scenarios } from '../../../server/scripts/demoScenarios.js'
import { fields, parseQuery, severities, statuses } from '../utils/incidents'

const storageKey = 'incidentflow.demo.v1'
const visitor = { name: 'Demo visitor', email: 'visitor@example.com', demo: true }

function changeStatus(item, to, resolutionNotes, at = new Date().toISOString()) {
  const from = item.status
  if (!statuses.includes(to) || from === to || (from === 'Resolved' && to !== 'Open')) {
    throw Error('Choose another valid status.')
  }
  const notes = to === 'Resolved' ? resolutionNotes?.trim() : undefined
  if (to === 'Resolved' && (!notes || notes.length > 2000)) throw Error('Enter resolution notes (1–2000 characters).')
  return {
    ...item, status: to, updatedAt: at, resolutionNotes: notes,
    resolvedAt: notes ? at : undefined,
    history: [...item.history, { from, to, at, resolutionNotes: notes }]
  }
}

function samples() {
  const now = Date.now()
  return scenarios.map(({ key, ageHours, status, prior, resolution, ...details }, index) => {
    const start = now - ageHours * 3600000
    const steps = prior ? ['Open', 'Investigating', 'Monitoring', 'Resolved'] : []
    steps.push(...statuses.slice(0, statuses.indexOf(status) + 1))
    let item = { ...details, _id: key, incidentId: 'INC-' + (1048 - index),
      createdAt: new Date(start).toISOString(), history: [] }
    steps.forEach((to, i) => {
      const at = new Date(start + i * (7 + index) * 60000).toISOString()
      item = changeStatus(item, to, prior || resolution, at)
    })
    return item
  })
}

function summary(rows) {
  const counts = (key, labels) => Object.fromEntries(labels.map(label =>
    [label, rows.filter(row => row[key] === label).length]))
  const byStatus = counts('status', statuses)
  return {
    byStatus, bySeverity: counts('severity', severities), total: rows.length,
    resolved: byStatus.Resolved, active: rows.length - byStatus.Resolved,
    activeCritical: rows.filter(row => row.status !== 'Resolved' && row.severity === 'Critical').length
  }
}

function list(rows, params) {
  const { search, status, severity, page, sort } = parseQuery(params)
  const limit = params.get('limit') === '5' ? 5 : 10
  const matches = rows.filter(row =>
    (!status || row.status === status) && (!severity || row.severity === severity) &&
    (!search || [row.title, row.service, row.incidentId].some(value => value.toLowerCase().includes(search.toLowerCase()))))
  if (sort === 'oldest') matches.reverse()
  const total = matches.length
  return { incidents: matches.slice((page - 1) * limit, page * limit),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) } }
}

function restore() {
  try {
    const saved = JSON.parse(globalThis.sessionStorage.getItem(storageKey))
    if (Array.isArray(saved) && saved.every(row => row?._id && Array.isArray(row.history)
        && statuses.includes(row.status) && severities.includes(row.severity))) return saved
  } catch { /* Storage may be unavailable in a private browser window. */ }
  return samples()
}

let rows
function save(next) {
  rows = next
  try { globalThis.sessionStorage.setItem(storageKey, JSON.stringify(rows)) }
  catch { /* Keep working in memory when storage is blocked or full. */ }
}

export function resetDemo() {
  rows = undefined
  try { globalThis.sessionStorage.removeItem(storageKey) } catch { /* Memory was cleared above. */ }
}

// Unknown requests fail locally. A demo action must never fall through to the account API.
export function demoRequest(path, method = 'GET', body) {
  if (!rows) save(restore())
  if (method === 'GET' && path === '/auth/me') return { user: visitor }
  if (method === 'GET' && path === '/incidents/stats') return summary(rows)
  const [route, query] = path.split('?')
  if (route === '/incidents') {
    if (method === 'GET') return list(rows, new URLSearchParams(query))
    if (method === 'POST') {
      const id = crypto.randomUUID()
      const createdAt = new Date().toISOString()
      const incident = changeStatus({ ...fields(body), _id: id, createdAt, history: [],
        incidentId: 'INC-' + id.slice(0, 8).toUpperCase() }, 'Open', undefined, createdAt)
      save([incident, ...rows])
      return { incident }
    }
  }
  const id = route.match(/^\/incidents\/([^/]+)$/)?.[1]
  const item = rows.find(row => row._id === id)
  if (!item) throw Object.assign(Error('Demo incident not found.'), { status: 404 })
  if (method === 'GET') return { incident: item }
  if (method === 'PATCH') {
    const incident = body.status ? changeStatus(item, body.status, body.resolutionNotes)
      : { ...item, ...fields(body), updatedAt: new Date().toISOString() }
    save(rows.map(row => row === item ? incident : row))
    return { incident }
  }
  if (method === 'DELETE') {
    save(rows.filter(row => row !== item))
    return null
  }
  throw Error('Unsupported demo action.')
}
