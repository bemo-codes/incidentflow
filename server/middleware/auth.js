import { User } from '../models/User.js'
import { verify, cookie } from '../utils/tokens.js'
import { ApiError } from './errors.js'

export const authenticate = config => async (req, res, next) => {
  const denied = new ApiError(401, 'Authentication required')
  let id
  try {
    id = verify(req.cookies[cookie], config)
  } catch {
    throw denied
  }
  req.user = await User.findById(id)
  if (!req.user) throw denied
  next()
}
