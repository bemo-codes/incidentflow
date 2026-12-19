import { expect, test, vi, afterEach } from 'vitest'
import { list as schema } from '../validators/incidents.js'
import { list } from '../controllers/incidents.js'
import { stats } from '../controllers/stats.js'
import { Incident } from '../models/Incident.js'

afterEach(() => vi.restoreAllMocks())
test.each([{ page: '0' }, { limit: '101' }, { sort: 'x' }, { search: 'x'.repeat(101) },
  { severity: 'urgent' }, { status: ['Open'] }, { owner: 'other' }])('rejects invalid query %j', query => {
  expect(schema.safeParse({ query }).success).toBe(false)
})
test('search is literal and scoped with stable pagination', async () => {
  const query = { page: '2', search: 'a.*[', status: 'Open', severity: 'High' }
  const find = vi.spyOn(Incident, 'find')
  vi.spyOn(Incident.collection, 'find').mockReturnValue({ toArray: async () => [] })
  vi.spyOn(Incident, 'countDocuments').mockResolvedValue(0)
  await list({ user: { _id: 'a'.repeat(24) }, validated: schema.parse({ query }) }, { json: vi.fn() })
  const filter = find.mock.calls[0][0]
  expect(String(filter.owner)).toBe('a'.repeat(24))
  expect(filter).toMatchObject({ severity: 'High', status: 'Open' })
  expect(filter.$or).toHaveLength(3)
  expect(filter.$or[0].title.test('a.*[')).toBe(true)
  expect(filter.$or[0].title.test('abc')).toBe(false)
  expect(find.mock.results[0].value.getOptions()).toMatchObject({ sort: { createdAt: -1, _id: -1 }, skip: 20, limit: 20 })
})
test('stats match owner first and count active critical separately', async () => {
  const aggregate = vi.spyOn(Incident, 'aggregate').mockResolvedValue([
    { _id: { status: 'Resolved', severity: 'Critical' }, count: 3 },
    { _id: { status: 'Monitoring', severity: 'Critical' }, count: 2 }
  ])
  const json = vi.fn()
  await stats({ user: { _id: 'mine' } }, { json })
  expect(aggregate.mock.calls[0][0][0]).toEqual({ $match: { owner: 'mine' } })
  expect(json.mock.calls[0][0]).toMatchObject({ total: 5, active: 2, activeCritical: 2,
    bySeverity: { Low: 0, Critical: 5 }, byStatus: { Open: 0, Monitoring: 2, Resolved: 3 } })
})
