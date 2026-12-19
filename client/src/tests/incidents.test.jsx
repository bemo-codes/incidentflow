import { test, expect } from 'vitest'
import { render, screen, waitFor, act, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Incidents from '../pages/Incidents'
import { transition } from '../components/incidents/StatusForm'
import { fields, parseQuery } from '../utils/incidents'
import { mockFetch, response } from './helpers'

const item = { _id:'abc', incidentId:'INC-1', title:'Outage', service:'API', status:'Monitoring', severity:'High',createdAt:'2026-01-01' }
function list(...incidents) {
  return response({ incidents, pagination:{ pages:incidents.length,total:incidents.length } })
}
function mount() {
  render(<MemoryRouter><Incidents/></MemoryRouter>)
}

test('whitelists create fields and validates trimmed limits', () => {
  const values = {...item, description:' details '}
  expect(fields(values)).toEqual({ title:'Outage', service:'API', severity:'High', description:'details' })
  expect(() => fields({...values,title:'   '})).toThrow(/title/)
  expect(() => fields({...values,service:'a'.repeat(101)})).toThrow(/service/)
  expect(() => fields({...values,description:'a'.repeat(5001)})).toThrow(/description/)
})

test('requires resolution notes only when resolving and only reopens to Open', () => {
  expect(transition('Monitoring','Resolved',' fixed ')).toEqual({status:'Resolved',resolutionNotes:'fixed'})
  expect(() => transition('Open','Resolved','  ')).toThrow(/notes/)
  expect(() => transition('Open','Resolved','x'.repeat(2001))).toThrow(/notes/)
  expect(() => transition('Resolved','Monitoring','')).toThrow()
  expect(transition('Resolved','Open','old')).toEqual({status:'Open'})
})

test('validates filters and aborts stale reads when search changes', async () => {
  expect(parseQuery(new URLSearchParams('page=-1&severity=x&sort=x'))).toEqual({page:1,limit:10,sort:'newest'})
  let finish
  const fn = mockFetch().mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
    .mockResolvedValueOnce(list(item)).mockResolvedValueOnce(list())
  mount()
  expect(screen.getByText(/Loading/)).toBeTruthy()
  await userEvent.type(screen.getByLabelText('Search'),'API')
  expect(await screen.findByText('Outage')).toBeTruthy()
  expect(fn.mock.calls[1][0]).toContain('search=API')
  expect(fn.mock.calls[0][1].signal.aborted).toBe(true)
  await act(async () => finish(list()))
  const incident = within(screen.getByRole('article'))
  expect(incident.getByRole('link', { name: 'Outage' }).getAttribute('href')).toBe('/incidents/abc')
  expect(incident.getByText('Monitoring')).toBeTruthy()
  await userEvent.selectOptions(screen.getByRole('combobox',{name:'Status'}),'Resolved')
  expect(await screen.findByText('No matching incidents.')).toBeTruthy()
  expect(fn.mock.calls[2][0]).toContain('status=Resolved')
})

test('deletes by database id only after confirmation and refreshes', async () => {
  const fn = mockFetch().mockResolvedValueOnce(list(item)).mockResolvedValueOnce(response(null,204)).mockResolvedValueOnce(list())
  mount()
  await userEvent.click(await screen.findByLabelText('Actions for Outage'))
  await userEvent.click(screen.getByRole('button',{name:'Delete'}))
  expect(fn).toHaveBeenCalledTimes(1)
  await userEvent.click(screen.getByText('Confirm deletion'))
  await waitFor(() => expect(screen.getByText('No incidents yet.')).toBeTruthy())
  expect(fn.mock.calls[1][0]).toBe('/api/incidents/abc')
  expect(fn.mock.calls[1][1].method).toBe('DELETE')
})

test('drawer retains the draft and selected severity when creation fails', async () => {
  const fn = mockFetch().mockResolvedValueOnce(list()).mockResolvedValueOnce(response({error:'Try again'},503))
  render(<MemoryRouter initialEntries={['/incidents?create=1']}><Incidents/></MemoryRouter>)
  const drawer = within(await screen.findByRole('dialog'))
  const title = drawer.getByLabelText('Title')
  expect(document.activeElement).toBe(title)
  await userEvent.type(title,'Timeout')
  await userEvent.type(drawer.getByLabelText('Service'),'API')
  await userEvent.type(drawer.getByLabelText(/Description/),'Slow response')
  await userEvent.click(drawer.getByRole('radio',{name:'Critical'}))
  await userEvent.click(drawer.getByRole('button',{name:'Create incident'}))
  expect((await drawer.findByRole('alert')).textContent).toBe('Try again')
  expect(title.value).toBe('Timeout')
  expect(drawer.getByRole('radio',{name:'Critical'}).checked).toBe(true)
  expect(JSON.parse(fn.mock.calls[1][1].body)).toEqual({title:'Timeout',service:'API',description:'Slow response',severity:'Critical'})
})
