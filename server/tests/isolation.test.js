import { test, expect, vi } from 'vitest'
import { connect } from '../config/database.js'

vi.mock('mongodb-memory-server', () => ({
  MongoMemoryServer: { create: async () => ({ getUri: () => 'mongodb://127.0.0.1:12345/disposable', stop: vi.fn() }) }
}))
vi.mock('../config/database.js', () => ({ connect: vi.fn(), disconnect: vi.fn(), ready: () => true }))
import './setup.js'

test('setup uses only the memory server generated URI', () => {
  expect(connect).toHaveBeenCalledExactlyOnceWith('mongodb://127.0.0.1:12345/disposable')
})
