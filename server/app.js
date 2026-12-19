import express from 'express'
import { incidents } from './routes/incidents.js'
import { authenticate } from './middleware/auth.js'
import { authRoutes } from './routes/auth.js'
import { csrf } from './middleware/csrf.js'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { ready } from './config/database.js'
import { errors } from './middleware/errors.js'

export function createApp(config, isReady = ready) {
  const app = express()
  app.set('env', config.NODE_ENV)
  app.use(helmet(), cookieParser(), express.json({ limit: '32kb' }))
  app.get('/api/health', (req, res) => {
    const connected = isReady()
    res.status(connected ? 200 : 503).json({ ready: connected })
  })
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'private, no-store')
    next()
  }, csrf)
  app.use('/api/auth', authRoutes(config))
  app.use('/api/incidents', authenticate(config), incidents)
  app.use((req, res) => res.status(404).json({ error: 'Route not found' }))
  app.use(errors)
  return app
}
