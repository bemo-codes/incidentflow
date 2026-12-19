import { test, expect, vi, afterEach } from 'vitest'
import { Incident } from '../models/Incident.js'
import { transition } from '../utils/transitions.js'
import { create, update, get, remove } from '../controllers/incidents.js'
import * as schemas from '../validators/incidents.js'
import { Types } from 'mongoose'

afterEach(() => vi.restoreAllMocks())
const owner = new Types.ObjectId()
const req = { user: { _id: owner }, validated: { params: { id: String(new Types.ObjectId()) }, body: { status: 'Investigating' } } }

test('resolution requires notes and reopening preserves history', () => {
  const doc = new Incident()
  transition(doc, 'Open')
  expect(() => transition(doc, 'Resolved')).toThrow()
  transition(doc, 'Resolved', 'fixed')
  expect(doc.resolvedAt).toEqual(doc.history[1].at)
  expect(() => transition(doc, 'Monitoring')).toThrow()
  transition(doc, 'Open')
  expect(doc.history[1].resolutionNotes).toBe('fixed')
  expect(doc.resolutionNotes).toBeUndefined()
  expect(doc.resolvedAt).toBeUndefined()
})
test.each(['history','owner','createdAt','updatedAt','incidentId','__v'])('rejects client %s', key => {
  expect(schemas.update.safeParse({ params: req.validated.params, body: { [key]: 'x' } }).success).toBe(false)
})
test.each([get, update, remove])('missing owner match gives 404', async handler => {
  const query = vi.spyOn(Incident, handler === remove ? 'findOneAndDelete' : 'findOne').mockResolvedValue(null)
  await expect(handler(req, {})).rejects.toMatchObject({ status: 404 })
  expect(query).toHaveBeenCalledWith({ owner, _id: req.validated.params.id })
})
test('update uses one versioned write for history and status', async () => {
  const doc = Incident.hydrate({ _id: new Types.ObjectId(), owner, status: 'Open', history: [], __v: 2,
    title: 'test', description: 'test', service: 'api', severity: 'High', incidentId: 'INC-1' })
  vi.spyOn(Incident, 'findOne').mockResolvedValue(doc)
  const write = vi.spyOn(Incident.collection, 'updateOne').mockResolvedValue({ matchedCount: 1 })
  await update(req, { json: vi.fn() })
  expect(write).toHaveBeenCalledTimes(1)
  const [filter, changes] = write.mock.calls[0]
  expect(filter).toMatchObject({ owner, __v: 2 })
  expect(changes.$set.status).toBe('Investigating')
  expect(changes.$push.history.$each[0].to).toBe('Investigating')
  expect(changes.$inc.__v).toBe(1)
})
test('identifier collisions have bounded retries', async () => {
  const save = vi.spyOn(Incident.prototype, 'save').mockRejectedValue({ code: 11000, keyPattern: { incidentId: 1 } })
  await expect(create(req, {})).rejects.toMatchObject({ status: 409 })
  expect(save).toHaveBeenCalledTimes(3)
})
