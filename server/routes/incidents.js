import { Router } from 'express'
import { stats } from '../controllers/stats.js'
import * as controller from '../controllers/incidents.js'
import * as schemas from '../validators/incidents.js'
import { validate } from '../middleware/validate.js'

export const incidents = Router()
incidents.get('/stats', stats)
incidents.get('/', validate(schemas.list), controller.list)
incidents.post('/', validate(schemas.create), controller.create)
incidents.get('/:id', validate(schemas.byId), controller.get)
incidents.patch('/:id', validate(schemas.update), controller.update)
incidents.delete('/:id', validate(schemas.byId), controller.remove)
