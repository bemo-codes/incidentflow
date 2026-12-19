import { fileURLToPath } from 'node:url'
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
  // Limit trust to the nearest reverse proxy on Render for the auth rate limiter.
  if (config.NODE_ENV === 'production' && process.env.RENDER === 'true') {
    app.set('trust proxy', 1)
  }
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
  const notFound = (req, res) => res.status(404).json({ error: 'Route not found' })
  app.use('/api', notFound)

  if (config.NODE_ENV === 'production') {
    const dist = fileURLToPath(new URL('../client/dist/', import.meta.url))
    app.use(express.static(dist, { index: false, redirect: false }))
    // Serve the entry point on direct visits to client routes. Missing assets stay 404s.
    const pages = ['/', '/incidents', '/incidents/:id', '/analytics', '/settings']
    app.get(['/login', '/register', ...pages, ...pages.map(path => path === '/' ? '/demo' : '/demo' + path)],
      (req, res) => res.sendFile('index.html', { root: dist }))
  }
  app.use(notFound)
  app.use(errors)
  return app
}
