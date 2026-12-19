import { beforeAll, expect, test, vi } from 'vitest'
import request from 'supertest'
import { app, login, incident, headers } from './setup.js'
import { Incident } from '../models/Incident.js'

const path = '/api/incidents'
let agent
beforeAll(async () => { agent = await login() })
const create = (body = incident) => agent.post(path).set(headers).send(body)
async function createPath() {
  const { body } = await create().expect(201)
  return path + '/' + body.incident._id
}
const change = (url, body) => agent.patch(url).set(headers).send(body)

test('all incident endpoints require authentication', async () => {
  for (const [method, suffix] of [['get',''], ['get','/stats'], ['get','/id'], ['patch','/id'], ['delete','/id'], ['post','']]) {
    await request(app)[method](path + suffix).set(headers).expect(401)
  }
})
test('creation assigns unique code, timestamps and initial history', async () => {
  const first = (await create().expect(201)).body.incident
  const second = (await create().expect(201)).body.incident
  expect(first.incidentId).toMatch(/^INC-[0-9A-F]{16}$/)
  expect(first.incidentId).not.toEqual(second.incidentId)
  expect(first.createdAt).toBeTruthy()
  expect(first.history).toEqual([{ to: 'Open', at: expect.any(String) }])
})
test.each([{ title: '  ' }, { severity: 'urgent' }, { service: 'x'.repeat(101) },
  { history: [] }, { status: 'Resolved' }, { owner: 'id' }, { createdAt: 0 }])('rejects bad input %j', async input => {
  await create({ ...incident, ...input }).expect(400)
})
test('rejects malformed ObjectId', async () => {
  await agent.get(path + '/bad').expect(400)
})
test('unknown ObjectId is missing', async () => {
  await agent.get(path + '/' + '0'.repeat(24)).expect(404)
})
test('edit fields without a history event', async () => {
  const url = await createPath()
  await change(url, { title: 'Changed' }).expect(200)
  const { body } = await agent.get(url).expect('Cache-Control', 'private, no-store').expect(200)
  expect(body.incident.title).toBe('Changed')
  expect(body.incident.history).toHaveLength(1)
})
test('delete only once', async () => {
  const url = await createPath()
  await agent.delete(url).set(headers).expect(204)
  await agent.get(url).expect(404)
})
test('foreign owner cannot read, edit, delete or list', async () => {
  const other = await login()
  const url = await createPath()
  await other.get(url).expect(404)
  await other.patch(url).set(headers).send({ title: 'Edited' }).expect(404)
  await other.delete(url).set(headers).expect(404)
  expect((await other.get(path).expect(200)).body.incidents).toEqual([])
  await agent.get(url).expect(200)
})
test('resolve requires notes and reopening retains old notes', async () => {
  const url = await createPath()
  await change(url, { status: 'Investigating' }).expect(200)
  await change(url, { status: 'Monitoring' }).expect(200)
  await change(url, { status: 'Resolved', resolutionNotes: ' ' }).expect(400)
  await change(url, { status: 'Resolved', resolutionNotes: 'Patched' }).expect(200)
  await change(url, { status: 'Open' }).expect(200)
  const { body: { incident: item } } = await agent.get(url).expect(200)
  expect(item.history.map(h => h.to)).toEqual(['Open','Investigating','Monitoring','Resolved','Open'])
  expect(item.history[3].resolutionNotes).toBe('Patched')
  expect(item.resolvedAt).toBeUndefined()
  expect(item.resolutionNotes).toBeUndefined()
})
test('failed write leaves status and history unchanged', async () => {
  const url = await createPath()
  vi.spyOn(Incident.collection, 'updateOne').mockRejectedValueOnce(new Error('private db details'))
  await change(url, { status: 'Monitoring' }).expect(500, { error: 'Internal server error' })
  const { body } = await agent.get(url).expect(200)
  expect(body.incident.status).toBe('Open')
  expect(body.incident.history).toHaveLength(1)
})
test('two edits of the same version yield one conflict', async () => {
  const url = await createPath()
  const original = Incident.prototype.save
  let release
  const barrier = new Promise(resolve => { release = resolve })
  let arrivals = 0
  vi.spyOn(Incident.prototype, 'save').mockImplementation(async function (...args) {
    if (++arrivals === 2) release()
    await barrier
    return original.apply(this, args)
  })
  const results = await Promise.all(['Monitoring','Investigating'].map(status => change(url, { status })))
  expect(results.map(r => r.status).sort()).toEqual([200, 409])
  const item = (await agent.get(url).expect(200)).body.incident
  expect(item.history).toHaveLength(2)
  expect(item.history[1].to).toBe(item.status)
})
test('search title, service and code literally', async () => {
  const { body } = await create({ ...incident, title: 'a.*[', service: 'ExampleSvc' }).expect(201)
  for (const search of ['a.*[', 'examplesvc', body.incident.incidentId]) {
    const result = await agent.get(path).query({ search }).expect(200)
    expect(result.body.incidents.map(i => i._id)).toEqual([body.incident._id])
  }
})
test('combined filters, sort and pagination', async () => {
  const fresh = await login()
  for (const severity of ['High','Low','High']) {
    await fresh.post(path).set(headers).send({ ...incident, severity }).expect(201)
  }
  const query = { status: 'Open', severity: 'High', limit: 1 }
  const newest = await fresh.get(path).query(query).expect(200)
  const oldest = await fresh.get(path).query({ ...query, sort: 'oldest' }).expect(200)
  const second = await fresh.get(path).query({ ...query, page: 2 }).expect(200)
  expect(newest.body.pagination).toEqual({ total: 2, page: 1, limit: 1, pages: 2 })
  expect(newest.body.incidents[0]).not.toHaveProperty('history')
  expect(newest.body.incidents).not.toEqual(oldest.body.incidents)
  expect(second.body.incidents).toEqual(oldest.body.incidents)
})
