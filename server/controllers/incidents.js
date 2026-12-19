import { randomBytes } from 'node:crypto'
import { Incident } from '../models/Incident.js'
import { ApiError } from '../middleware/errors.js'
import { transition } from '../utils/transitions.js'

export async function list(req, res) {
  const { search, status, severity, page, limit, sort } = req.validated.query
  const filter = { owner: req.user._id }
  if (status) filter.status = status
  if (severity) filter.severity = severity
  if (search) {
    const literal = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ title: literal }, { service: literal }, { incidentId: literal }]
  }
  const order = sort === 'oldest' ? 1 : -1
  const [incidents, total] = await Promise.all([
    Incident.find(filter).select('-history').sort({ createdAt: order, _id: order })
      .skip((page - 1) * limit).limit(limit).lean(),
    Incident.countDocuments(filter)
  ])
  res.json({ incidents, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
}

const owned = req => ({ owner: req.user._id, _id: req.validated.params.id })
function found(doc) {
  if (!doc) throw new ApiError(404, 'Incident not found')
  return doc
}

export async function create(req, res) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const incident = new Incident({
      ...req.validated.body, owner: req.user._id,
      incidentId: 'INC-' + randomBytes(8).toString('hex').toUpperCase()
    })
    transition(incident, 'Open')
    try {
      await incident.save()
      return res.status(201).json({ incident })
    } catch (error) {
      if (error.code !== 11000 || !error.keyPattern?.incidentId) throw error
    }
  }
  throw new ApiError(409, 'Could not allocate incident ID')
}

export async function get(req, res) {
  res.json({ incident: found(await Incident.findOne(owned(req))) })
}

export async function update(req, res) {
  const incident = found(await Incident.findOne(owned(req)))
  const { status, resolutionNotes, ...fields } = req.validated.body
  if (status) transition(incident, status, resolutionNotes)
  incident.set(fields)
  incident.$where = { owner: req.user._id }
  await incident.save()
  res.json({ incident })
}

export async function remove(req, res) {
  found(await Incident.findOneAndDelete(owned(req)))
  res.status(204).end()
}
