import { test, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Overview from '../pages/Overview'
import Analytics from '../pages/Analytics'
import { Session } from '../context/Session'
import { share } from '../components/charts/Distributions'
import { mockFetch, response } from './helpers'

const stats = { total:10, activeCritical:2, active:6, resolved:4,
  bySeverity:{Critical:3,High:2,Medium:4,Low:1}, byStatus:{Open:3,Monitoring:1,Investigating:2,Resolved:4} }

test('loads metrics independently from the five most recent rows', async () => {
  const resolved = {_id:'r', incidentId:'INC-R', title:'Recovered', status:'Resolved', severity:'Low', createdAt:'2026-02-02'}
  const fn = mockFetch().mockResolvedValueOnce(response(stats)).mockResolvedValueOnce(response({incidents:[resolved]})).mockResolvedValue(response({incidents:[]}))
  render(<MemoryRouter><Session.Provider value={{user:{name:'Sam'}}}><Overview/></Session.Provider></MemoryRouter>)
  expect((await screen.findByRole('link',{name:'Recovered'})).getAttribute('href')).toBe('/incidents/r')
  expect(screen.getByText('Active critical').parentElement.textContent).toBe('Active critical2')
  expect(fn.mock.calls.slice(2).map(([path]) => path)).toEqual(
    ['&severity=Critical',''].flatMap(filter => ['Open','Monitoring','Investigating'].map(status =>
      '/api/incidents?status='+status+filter+'&sort=newest&limit=5')))
  expect(fn.mock.calls.slice(0,2).map(([path]) => path)).toEqual(['/api/incidents/stats','/api/incidents?sort=newest&limit=5'])
})

test('analytics counts all critical incidents and handles zero totals', async () => {
  expect(share(0,0)).toBe('0.0%')
  mockFetch().mockResolvedValue(response(stats))
  render(<Analytics/>)
  expect((await screen.findByText('All critical')).parentElement.textContent).toBe('All critical3')
  expect(screen.getByText('60.0%')).toBeTruthy()
  expect(screen.getByText('Monitoring')).toBeTruthy()
})

test('prioritizes older critical incidents and suppresses duplicate recent rows', async () => {
  const critical = {_id:'a',incidentId:'INC-A',title:'Older',severity:'Critical',status:'Monitoring',createdAt:'2026-01-01'}
  const other = {...critical,_id:'b',incidentId:'INC-B',title:'Newer',severity:'Low',createdAt:'2026-02-01'}
  mockFetch().mockImplementation(async path => path.endsWith('/stats') ?
    response({...stats,active:2,activeCritical:1,byStatus:{Monitoring:2}}) :
    response({incidents:path.includes('Critical')?[critical]:[other,critical]}))
  render(<MemoryRouter><Overview/></MemoryRouter>)
  await screen.findByText('Older')
  const rows = screen.getAllByRole('article')
  expect(rows).toHaveLength(2)
  expect(rows[0].textContent).toContain('Older')
  expect(rows[1].textContent).toContain('Newer')
  expect(screen.queryByText('Recent incidents')).toBeNull()
})

test('empty analytics provides a create action without percentages', async () => {
  mockFetch().mockResolvedValue(response({total:0}))
  render(<MemoryRouter><Analytics/></MemoryRouter>)
  const create = await screen.findByRole('link',{name:'Create your first incident'})
  expect(create.getAttribute('href')).toBe('/incidents?create=1')
  expect(screen.queryByText(/%/)).toBeNull()
})

test('new workspaces show onboarding instead of empty incident widgets', async () => {
  mockFetch().mockResolvedValueOnce(response({total:0,active:0,byStatus:{}})).mockResolvedValueOnce(response({incidents:[]}))
  render(<MemoryRouter><Overview/></MemoryRouter>)
  expect(await screen.findByText('Your incident workspace is ready.')).toBeTruthy()
  expect(screen.getByRole('link',{name:'Create your first incident'}).getAttribute('href')).toBe('/incidents?create=1')
  expect(screen.queryByText('Recent incidents')).toBeNull()
  expect(screen.queryByText('Active critical')).toBeNull()
})
