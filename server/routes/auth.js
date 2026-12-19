import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import * as auth from '../controllers/auth.js'
import * as schemas from '../validators/auth.js'
import { validate } from '../middleware/validate.js'
import { authenticate } from '../middleware/auth.js'

export function authRoutes(config) {
  const router = Router()
  const limit = rateLimit({
    windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
    message: { error: 'Too many attempts' }
  })
  router.post('/register', limit, validate(schemas.register), auth.register(config))
  router.post('/login', limit, validate(schemas.login), auth.login(config))
  router.get('/me', authenticate(config), auth.me)
  router.post('/logout', auth.logout(config))
  return router
}
