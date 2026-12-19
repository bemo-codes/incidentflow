import { beforeEach, afterEach, expect, test, vi } from 'vitest'
import mongoose, { Types } from 'mongoose'
import dotenv from 'dotenv'
import { connect, disconnect } from '../config/database.js'
import { User } from '../models/User.js'
import { Incident } from '../models/Incident.js'
import { buildDemo, distribution, run } from '../scripts/seedDemo.js'

vi.mock('../config/database.js', () => ({ connect: vi.fn(), disconnect: vi.fn() }))
vi.mock('dotenv', () => ({ default: { config: vi.fn() } }))

const owner = new Types.ObjectId()
const now = new Date('2026-12-19T10:00:00Z')
const counts = {
  total: 24, active: 14, activeCritical: 2,
  byStatus: { Open: 5, Investigating: 5, Monitoring: 4, Resolved: 10 },
  bySeverity: { Critical: 4, High: 7, Medium: 8, Low: 5 }
}

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'development')
  vi.stubEnv('MONGODB_URI', 'mongodb://offline.invalid/demo')
  vi.stubEnv('JWT_SECRET', 'x'.repeat(40))
  dotenv.config.mockReturnValue({ parsed: {} })
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(mongoose, 'set').mockReturnValue(mongoose)
  vi.spyOn(User, 'findOne').mockResolvedValue({ _id: owner })
  vi.spyOn(Incident, 'listIndexes').mockResolvedValue([{ key: { incidentId: 1 }, unique: true }])
  vi.spyOn(Incident, 'find').mockResolvedValue([])
  vi.spyOn(Incident.collection, 'insertOne').mockResolvedValue({ acknowledged: true })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
  vi.unstubAllEnvs()
})

test('validates all fictional records, exact counts, histories and dates', async () => {
  const docs = await buildDemo(owner, now)
  expect(distribution(docs)).toEqual(counts)
  expect(new Set(docs.map(doc => doc.incidentId)).size).toBe(24)
  let reopened = 0
  for (const doc of docs) {
    expect(doc.owner).toEqual(owner)
    expect(doc.incidentId).toMatch(/^INC-[A-F0-9]{16}$/)
    expect(doc.description.split(/\.\s+/).length).toBeGreaterThanOrEqual(2)
    expect(doc.description.split(/\.\s+/).length).toBeLessThanOrEqual(4)
    expect(+doc.createdAt).toBeGreaterThan(+now - 30 * 86400000)
    expect(doc.history[0].to).toBe('Open')
    expect(doc.history[0].at).toEqual(doc.createdAt)
    expect(doc.history.at(-1).to).toBe(doc.status)
    expect(doc.history.at(-1).at).toEqual(doc.updatedAt)
    expect(+doc.updatedAt).toBeLessThanOrEqual(+now)
    for (const [index, event] of doc.history.entries()) {
      const previous = doc.history[index - 1]
      expect(event.from).toBe(previous?.to)
      expect(event.to).not.toBe(event.from)
      if (previous) expect(+event.at).toBeGreaterThan(+previous.at)
      if (event.to === 'Resolved') expect(event.resolutionNotes.trim().length).toBeGreaterThan(0)
      else expect(event.resolutionNotes).toBeUndefined()
      if (event.from === 'Resolved') {
        expect(event.to).toBe('Open')
        expect(previous.resolutionNotes).toBeTruthy()
        reopened++
      }
    }
    expect(doc.resolvedAt).toEqual(doc.status === 'Resolved' ? doc.updatedAt : undefined)
    expect(doc.resolutionNotes).toBe(doc.history.at(-1).resolutionNotes)
  }
  expect(reopened).toBe(2)
})

test('dry run validates offline without reading settings or connecting', async () => {
  await run(['--dry-run'])
  expect(console.log).toHaveBeenCalledWith(expect.stringContaining('Offline'), counts)
  expect(dotenv.config).not.toHaveBeenCalled()
  expect(connect).not.toHaveBeenCalled()
  expect(User.findOne).not.toHaveBeenCalled()
  expect(Incident.collection.insertOne).not.toHaveBeenCalled()
})

test('rejects missing, ambiguous or unrecognized confirmation', async () => {
  for (const args of [[], ['--dry-run','--confirm'], ['--confirm','--owner'], ['--yes']]) {
    await expect(run(args)).rejects.toThrow('--confirm')
  }
  expect(dotenv.config).not.toHaveBeenCalled()
  expect(connect).not.toHaveBeenCalled()
})

test('rejects non-development modes including a conflicting file setting', async () => {
  for (const mode of ['production','test','staging','']) {
    vi.stubEnv('NODE_ENV',mode)
    await expect(run(['--confirm'])).rejects.toThrow('development')
    await expect(run(['--dry-run'])).rejects.toThrow('development')
  }
  vi.stubEnv('NODE_ENV','development')
  dotenv.config.mockReturnValueOnce({ parsed: { NODE_ENV: 'production' } })
  await expect(run(['--confirm'])).rejects.toThrow('development')
  vi.stubEnv('NODE_ENV',undefined)
  await expect(run(['--confirm'])).rejects.toThrow('development')
  expect(connect).not.toHaveBeenCalled()
})

test('requires the existing demo owner and unique index and rejects foreign collisions', async () => {
  User.findOne.mockResolvedValueOnce(null)
  await expect(run(['--confirm'])).rejects.toThrow('not found')
  expect(User.findOne).toHaveBeenCalledWith({ email:'shivam.demo@example.com' }, { _id:1 })
  Incident.listIndexes.mockResolvedValueOnce([])
  await expect(run(['--confirm'])).rejects.toThrow('unique incidentId')
  Incident.find.mockResolvedValueOnce([{ owner:new Types.ObjectId() }])
  await expect(run(['--confirm'])).rejects.toThrow('another account')
  expect(Incident.collection.insertOne).not.toHaveBeenCalled()
  expect(disconnect).toHaveBeenCalledTimes(3)
})

test('Mongoose sends historical timestamps and reruns skip edited records', async () => {
  const saved = []
  Incident.collection.insertOne.mockImplementation(async doc => {
    expect(doc.owner).toEqual(owner)
    expect(doc.createdAt).toEqual(doc.history[0].at)
    expect(doc.updatedAt).toEqual(doc.history.at(-1).at)
    expect(+doc.updatedAt).toBeLessThan(Date.now())
    saved.push(Incident.hydrate(doc))
    return { acknowledged:true, insertedId:doc._id }
  })
  Incident.find.mockImplementation(async ({incidentId}) =>
    incidentId ? saved.filter(doc => incidentId.$in.includes(doc.incidentId)) : saved)
  await run(['--confirm'])
  expect(distribution(saved)).toEqual(counts)
  saved[0].title = 'Manually edited'
  await run(['--confirm'])
  expect(saved[0].title).toBe('Manually edited')
  expect(Incident.collection.insertOne).toHaveBeenCalledTimes(24)
  expect(console.log).toHaveBeenLastCalledWith('Fictional incidents inserted:',0,'Existing IDs skipped:',24)
  expect(disconnect).toHaveBeenCalledTimes(2)
})

test('detects a missing timestamp readback and disconnects', async () => {
  await expect(run(['--confirm'])).rejects.toThrow('Timestamp verification failed')
  expect(disconnect).toHaveBeenCalledOnce()
})
