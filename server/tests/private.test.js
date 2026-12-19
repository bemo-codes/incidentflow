import { expect, test, vi } from 'vitest'
import { randomBytes } from 'node:crypto'
import { createApp } from '../app.js'
import { inject } from './inject.js'
import { User } from '../models/User.js'

const app = createApp({ NODE_ENV: 'production', JWT_SECRET: randomBytes(32), JWT_EXPIRES_IN: '1h' })
const headers = { 'x-incidentflow': '1' }
const body = { name: 'Kim', email: '  KIM@example.com', password: 'example123' }
const register = options => inject(app, '/api/auth/register', { method: 'POST', headers, body, ...options })

test('rejects missing CSRF header and cross-site requests', async () => {
  expect((await register({ headers: {} })).status).toBe(403)
  expect((await register({ headers: { ...headers, 'sec-fetch-site': 'cross-site' } })).status).toBe(403)
})
test('rejects overlong UTF-8 passwords and extra fields', async () => {
  expect((await register({ body: { ...body, password: 'é'.repeat(37) } })).status).toBe(400)
  expect((await register({ body: { ...body, admin: true } })).status).toBe(400)
})
test('production session authenticates only a valid cookie', async () => {
  const create = vi.spyOn(User, 'create').mockImplementation(data => new User(data))
  const response = await register({})
  expect(response.status).toBe(201)
  expect(response.body.user.email).toBe('kim@example.com')
  expect(response.body.user).not.toHaveProperty('passwordHash')
  const cookie = [response.headers['set-cookie']].flat()[0]
  expect(cookie).toMatch(/HttpOnly.*Secure.*SameSite=Strict/)
  const me = cookie => inject(app, '/api/auth/me', { headers: { cookie } })
  expect((await me('incidentflow=bad')).status).toBe(401)
  vi.spyOn(User, 'findById').mockResolvedValue(await create.mock.results[0].value)
  const current = await me(cookie.split(';')[0])
  expect(current.body).toEqual(response.body)
  expect(current.headers['cache-control']).toBe('private, no-store')
  vi.restoreAllMocks()
})
