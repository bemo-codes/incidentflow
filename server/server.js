import dotenv from 'dotenv'
import { createApp } from './app.js'
import { parseEnv } from './config/env.js'
import { connect, disconnect } from './config/database.js'
import { once } from 'node:events'

let server
async function shutdown() {
  try {
    if (server?.listening) {
      await new Promise(resolve => server.close(resolve))
    }
    await disconnect()
  } catch {
    console.error('Shutdown failed')
    process.exitCode = 1
  }
}

try {
  dotenv.config({ quiet: true })
  const config = parseEnv(process.env)
  await connect(config.MONGODB_URI)
  server = createApp(config).listen(config.PORT)
  await once(server, 'listening')
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
  console.log('IncidentFlow listening on port', config.PORT)
} catch {
  console.error('Startup failed. Check environment settings, database access and port.')
  process.exitCode = 1
  await shutdown()
}
