import { ApiError } from './errors.js'

export function csrf(req, res, next) {
  const unsafe = !['GET', 'HEAD', 'OPTIONS'].includes(req.method)
  if (req.get('Sec-Fetch-Site') === 'cross-site' || (unsafe && req.get('X-IncidentFlow') !== '1')) {
    throw new ApiError(403, 'Request forbidden')
  }
  next()
}
