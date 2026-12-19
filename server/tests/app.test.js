import { expect, test } from 'vitest'
import { inject } from './inject.js'
import { createApp } from '../app.js'
import { parseEnv } from '../config/env.js'

const app = createApp({ NODE_ENV: 'test' }, () => false)
test('readiness reflects connection state and sets security headers', async () => {
  expect(await inject(app, '/api/health')).toMatchObject({
    headers: { 'x-content-type-options': 'nosniff' }, status: 503, body: { ready: false }
  })
  expect(await inject(createApp({}, () => true), '/api/health')).toMatchObject({ status: 200, body: { ready: true } })
})
test('unknown routes and invalid bodies have safe responses', async () => {
  expect(await inject(app, '/unknown')).toMatchObject({ status: 404, body: { error: 'Route not found' } })
  expect(await inject(app, '/', { method: 'POST', body: '{' })).toMatchObject({ status: 400, body: { error: 'Invalid request' } })
  expect((await inject(app, '/', { method: 'POST', body: { text: 'x'.repeat(33000) } })).status).toBe(413)
})
test('invalid settings never expose values', () => {
  expect(() => parseEnv({ JWT_SECRET: 'private' })).toThrow(/^Invalid settings for MONGODB_URI, JWT_SECRET$/)
})
