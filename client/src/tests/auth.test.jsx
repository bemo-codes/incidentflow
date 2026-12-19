import { beforeEach, test, expect, vi } from 'vitest'
import { screen, render, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { credentials } from '../utils/validation'
import { api } from '../services/api'
import { mockFetch, response } from './helpers'

beforeEach(() => {
  // Node can shadow Vitest's jsdom storage with an unavailable global.
  const storage = globalThis.jsdom.window.localStorage
  storage.clear()
  vi.stubGlobal('localStorage', storage)
})

function mount() {
  render(<MemoryRouter initialEntries={['/settings']}><App/></MemoryRouter>)
}

test('restores before showing private content and signs out', async () => {
  const fetcher = mockFetch().mockResolvedValueOnce(response({user:{name:'Sam',email:'sam@example.org'}}))
    .mockResolvedValueOnce(response(null,204))
  mount()
  expect(screen.getByText(/Restoring/)).toBeTruthy()
  expect(await screen.findByText('sam@example.org')).toBeTruthy()
  await userEvent.click(within(screen.getByRole('main')).getByRole('button',{name:'Sign out'}))
  expect(await screen.findByText('Welcome back')).toBeTruthy()
  expect(screen.queryByText('sam@example.org')).toBeNull()
  expect(fetcher).toHaveBeenLastCalledWith('/api/auth/logout',expect.objectContaining({
    method:'POST', credentials:'same-origin', headers:expect.objectContaining({'X-IncidentFlow':'1'})
  }))
})

test('keeps theme switching available when storage access is denied', async () => {
  const denied = () => { throw new DOMException('Blocked', 'SecurityError') }
  vi.stubGlobal('localStorage', { getItem: denied, setItem: denied })
  mockFetch().mockResolvedValue(response({user:{name:'Sam',email:'sam@example.org'}}))
  mount()
  const light = await screen.findByRole('button', { name: 'Light', pressed:false })
  expect(document.documentElement.dataset.theme).toBe('dark')
  await userEvent.click(light)
  expect(light.getAttribute('aria-pressed')).toBe('true')
  expect(document.documentElement.dataset.theme).toBe('light')
})

test('protects settings when signed out', async () => {
  mockFetch().mockResolvedValue(response({error:'Unauthorized'},401))
  mount()
  expect(await screen.findByLabelText('Email')).toBeTruthy()
  expect(screen.queryByText('Appearance')).toBeNull()
})

test('trims registration data and checks confirmation and UTF-8 bytes', () => {
  const values = {name:' Sam ',email:' SAM@example.org ',password:'abcdefgh',confirmation:'abcdefgh'}
  expect(credentials(values)).toEqual({name:'Sam',email:'sam@example.org',password:'abcdefgh'})
  expect(() => credentials({...values,confirmation:'wrong'})).toThrow(/match/)
  expect(() => credentials({...values,password:'界'.repeat(25)})).toThrow(/72/)
})

test('exposes conflicts and rate limits without retrying', async () => {
  const fn = mockFetch().mockResolvedValueOnce(response({error:'Changed'},409)).mockResolvedValueOnce(response({},429))
  await expect(api('/incidents/id','PATCH',{})).rejects.toMatchObject({status:409,message:'Changed'})
  await expect(api('/auth/login','POST',{})).rejects.toThrow(/later/)
  expect(fn).toHaveBeenCalledTimes(2)
})

test('password visibility toggles without submitting credentials', async () => {
  const fetcher = mockFetch().mockResolvedValue(response({error:'Unauthorized'},401))
  mount()
  const input = await screen.findByLabelText('Password')
  expect(input.type).toBe('password')
  await userEvent.click(screen.getByRole('button',{name:'Show password'}))
  expect(input.type).toBe('text')
  await userEvent.click(screen.getByRole('button',{name:'Hide password'}))
  expect(input.type).toBe('password')
  expect(fetcher).toHaveBeenCalledTimes(1)
})

test('sidebar preference and keyboard commands work from settings', async () => {
  mockFetch().mockResolvedValue(response({user:{name:'Sam',email:'sam@example.org'}}))
  mount()
  await userEvent.click(await screen.findByRole('button',{name:'Collapse sidebar'}))
  expect(window.localStorage.getItem('sidebar')).toBe('compact')
  await userEvent.keyboard('{Control>}k{/Control}')
  const input = await screen.findByRole('combobox',{name:'Search commands'})
  expect(document.activeElement).toBe(input)
  await userEvent.keyboard('{ArrowUp}')
  expect(screen.getByRole('option',{selected:true}).textContent).toBe('Toggle appearance')
  await userEvent.keyboard('{Enter}')
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(window.localStorage.getItem('appearance')).toBe('light')
})
