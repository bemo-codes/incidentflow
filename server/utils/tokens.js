import jwt from 'jsonwebtoken'

export const cookie = 'incidentflow'
export const cookieOptions = config => ({
  httpOnly: true, secure: config.NODE_ENV === 'production', sameSite: 'strict', path: '/'
})

export function issue(res, id, config) {
  const token = jwt.sign({}, config.JWT_SECRET, { subject: id, expiresIn: config.JWT_EXPIRES_IN })
  res.cookie(cookie, token, { ...cookieOptions(config), expires: new Date(jwt.decode(token).exp * 1000) })
}

export function verify(token, config) {
  const payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] })
  if (!payload.exp || !/^[a-f0-9]{24}$/.test(payload.sub)) throw new Error('Invalid session')
  return payload.sub
}
