import bcrypt from 'bcryptjs'
import { User } from '../models/User.js'
import { cookie, cookieOptions, issue } from '../utils/tokens.js'
import { ApiError } from '../middleware/errors.js'

const publicUser = ({ id, name, email }) => ({ user: { id, name, email } })
const dummyHash = bcrypt.hashSync('unavailable account', 12)

export const register = config => async (req, res) => {
  const { name, email, password } = req.validated.body
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) })
  issue(res, user.id, config)
  res.status(201).json(publicUser(user))
}

export const login = config => async (req, res) => {
  const { email, password } = req.validated.body
  const user = await User.findOne({ email }).select('+passwordHash')
  const valid = await bcrypt.compare(password, user?.passwordHash ?? dummyHash)
  if (!user || !valid) throw new ApiError(401, 'Invalid email or password')
  issue(res, user.id, config)
  res.json(publicUser(user))
}

export const me = (req, res) => res.json(publicUser(req.user))
export const logout = config => (req, res) => {
  res.clearCookie(cookie, cookieOptions(config)).status(204).end()
}
