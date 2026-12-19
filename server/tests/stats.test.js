import { test, expect } from 'vitest'
import { login, headers, incident } from './setup.js'

const path = '/api/incidents'
test('empty stats include all categories', async () => {
  const agent = await login()
  const { body } = await agent.get(path + '/stats').expect(200)
  expect(body).toMatchObject({ total: 0, active: 0, activeCritical: 0,
    byStatus: { Open: 0, Investigating: 0, Monitoring: 0, Resolved: 0 },
    bySeverity: { Low: 0, Medium: 0, High: 0, Critical: 0 } })
})
test('stats ignore list filters and other owners', async () => {
  const agent = await login()
  const other = await login()
  await other.post(path).set(headers).send(incident).expect(201)
  for (const status of ['Open','Investigating','Monitoring','Resolved']) {
    const severity = status === 'Monitoring' ? 'Low' : 'Critical'
    const { body } = await agent.post(path).set(headers).send({ ...incident, severity }).expect(201)
    if (status === 'Open') continue
    const resolutionNotes = status === 'Resolved' ? 'fixed' : undefined
    await agent.patch(path + '/' + body.incident._id).set(headers).send({ status, resolutionNotes }).expect(200)
  }
  const result = await agent.get(path + '/stats?severity=Low').expect(200)
  expect(result.body).toEqual({
    total: 4, open: 1, investigating: 1, monitoring: 1, resolved: 1, active: 3, activeCritical: 2,
    byStatus: { Open: 1, Investigating: 1, Monitoring: 1, Resolved: 1 },
    bySeverity: { Low: 1, Medium: 0, High: 0, Critical: 3 }
  })
})
