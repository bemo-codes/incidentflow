import { beforeAll, afterAll, afterEach, vi } from 'vitest'
import { randomBytes, randomUUID } from 'node:crypto'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { fileURLToPath } from 'node:url'
import request from 'supertest'
import { connect, disconnect } from '../config/database.js'
import { createApp } from '../app.js'

export const config = { NODE_ENV: 'test', JWT_SECRET: randomBytes(48).toString('hex'), JWT_EXPIRES_IN: '1h' }
export const headers = { 'X-IncidentFlow': '1' }
export const account = () => ({ name: 'Alex', email: randomUUID() + '@example.com', password: 'samplePass123' })
export const incident = { title: 'Gateway outage', description: 'Failed probes', service: 'Payments', severity: 'Critical' }
export const app = createApp(config)
export async function login() {
  const agent = request.agent(app)
  await agent.post('/api/auth/register').set(headers).send(account()).expect(201)
  return agent
}

let db
beforeAll(async () => {
  const downloadDir = fileURLToPath(new URL('../../node_modules/.cache/mongodb-memory-server/', import.meta.url))
  db = await MongoMemoryServer.create({ binary: { downloadDir } })
  await connect(db.getUri())
})
afterEach(() => vi.restoreAllMocks())
afterAll(async () => {
  try {
    await disconnect()
  } finally {
    await db?.stop()
  }
})
