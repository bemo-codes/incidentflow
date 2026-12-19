import { afterEach, beforeEach, expect, test, vi } from 'vitest'

beforeEach(() => {
  vi.resetModules()
  globalThis.history.replaceState(null, '', '/demo')
  vi.stubGlobal('sessionStorage', globalThis.jsdom.window.sessionStorage)
  globalThis.sessionStorage.clear()
  vi.stubGlobal('fetch', vi.fn(() => { throw Error('Unexpected network request') }))
})

afterEach(() => {
  globalThis.history.replaceState(null, '', '/')
  expect(fetch).not.toHaveBeenCalled()
  vi.unstubAllGlobals()
})

test('demo deep links load fictional records, stats and filtered pages locally', async () => {
  globalThis.history.replaceState(null, '', '/demo/incidents')
  const { api } = await import('../services/api')
  expect((await api('/auth/me')).user.demo).toBe(true)
  const stats = await api('/incidents/stats')
  expect(stats).toMatchObject({ total: 24, active: 14, activeCritical: 2, resolved: 10,
    byStatus: { Open: 5, Investigating: 5, Monitoring: 4, Resolved: 10 } })
  const filtered = await api('/incidents?status=Open&severity=Critical&search=ORDERS')
  expect(filtered.incidents.map(row => row.service)).toEqual(['Orders API'])
  const last = await api('/incidents?sort=oldest&page=3')
  expect(last.incidents).toHaveLength(4)
  expect(last.incidents.at(-1)._id).toBe('database-timeout')
  await expect(api('/auth/login', 'POST', {})).rejects.toMatchObject({ status: 404 })
})

test('demo edits survive refresh, retain resolution history and reset independently', async () => {
  const { api } = await import('../services/api')
  const fields = { title: 'Timeout', service: 'Cart', severity: 'Critical', description: 'Slow checkout' }
  const { incident } = await api('/incidents', 'POST', fields)
  const path = '/incidents/' + incident._id
  await api(path, 'PATCH', { ...fields, title: 'Slow cart' })
  await expect(api(path, 'PATCH', { status: 'Resolved', resolutionNotes: ' ' })).rejects.toThrow()
  await api(path, 'PATCH', { status: 'Resolved', resolutionNotes: 'Restored' })
  expect(await api('/incidents/stats')).toMatchObject({ total: 25, resolved: 11 })
  vi.resetModules()
  const { api: reloaded } = await import('../services/api')
  const { incident: reopened } = await reloaded(path, 'PATCH', { status: 'Open' })
  expect(reopened.title).toBe('Slow cart')
  expect(reopened.history.at(-2).resolutionNotes).toBe('Restored')
  expect(reopened.resolutionNotes).toBeUndefined()
  await reloaded(path, 'DELETE')
  await expect(reloaded(path)).rejects.toMatchObject({ status: 404 })
  await reloaded('/incidents/database-timeout', 'DELETE')
  expect((await reloaded('/incidents/stats')).total).toBe(23)
  const { resetDemo } = await import('../services/demo')
  resetDemo()
  expect((await reloaded('/incidents/stats')).total).toBe(24)
})

test('blocked browser storage still allows an in-memory demo', async () => {
  const denied = () => { throw Error('Storage denied') }
  vi.stubGlobal('sessionStorage', { getItem: denied, setItem: denied, removeItem: denied })
  const { api } = await import('../services/api')
  await api('/incidents/database-timeout', 'DELETE')
  expect((await api('/incidents/stats')).activeCritical).toBe(1)
})
