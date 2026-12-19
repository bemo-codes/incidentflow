// Run after npm run build. These requests use the real Vite output without an Atlas connection.
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../app.js'

const app = createApp({ NODE_ENV: 'production' }, () => false)
const page = await request(app).get('/').expect(200).expect('Content-Type', /html/)
assert.match(page.text, /id="root"/)
const script = page.text.match(/src="(\/assets\/[^"]+\.js)"/)
assert.ok(script, 'Expected a compiled frontend entry point')
await request(app).get(script[1]).expect(200).expect('Content-Type', /javascript/)
const pages = ['/incidents', '/incidents/example', '/analytics', '/settings']
for (const path of ['/login', '/register', '/demo', ...pages, ...pages.map(path => '/demo' + path)]) {
  const response = await request(app).get(path).expect(200)
  assert.equal(response.text, page.text, path)
}
await request(app).get('/assets/missing.js').expect(404)
await request(app).get('/api/unknown').set('Accept', 'text/html').expect(404, { error: 'Route not found' })
await request(app).get('/api/health').expect(503, { ready: false })
await request(app).get('/api/incidents').expect(401)
await request(app).post('/login').expect(404)
console.log('Production routing and static asset checks passed')
