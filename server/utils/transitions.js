import { ApiError } from '../middleware/errors.js'

export const statuses = ['Open', 'Investigating', 'Monitoring', 'Resolved']
export const severities = ['Low', 'Medium', 'High', 'Critical']

export function transition(doc, status, notes, at = new Date()) {
  const from = doc.status
  if (from === status || (from === 'Resolved' && status !== 'Open')) {
    throw new ApiError(400, 'Invalid transition')
  }
  if (status === 'Resolved' ? !notes : notes !== undefined) {
    throw new ApiError(400, 'Resolution notes required only when resolving')
  }
  doc.status = status
  doc.resolvedAt = status === 'Resolved' ? at : undefined
  doc.resolutionNotes = notes
  doc.history.push({ from, to: status, at, resolutionNotes: notes })
}
