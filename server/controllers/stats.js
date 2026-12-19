import { Incident } from '../models/Incident.js'
import { statuses, severities } from '../utils/transitions.js'

const empty = keys => Object.fromEntries(keys.map(key => [key, 0]))

export async function stats(req, res) {
  const rows = await Incident.aggregate([
    { $match: { owner: req.user._id } },
    { $group: { _id: { status: '$status', severity: '$severity' }, count: { $sum: 1 } } }
  ])
  const byStatus = empty(statuses)
  const bySeverity = empty(severities)
  let total = 0
  let activeCritical = 0
  for (const { _id: { status, severity }, count } of rows) {
    total += count
    byStatus[status] += count
    bySeverity[severity] += count
    if (status !== 'Resolved' && severity === 'Critical') activeCritical += count
  }
  res.json({
    total, open: byStatus.Open, investigating: byStatus.Investigating,
    monitoring: byStatus.Monitoring, resolved: byStatus.Resolved,
    active: total - byStatus.Resolved, activeCritical, byStatus, bySeverity
  })
}
