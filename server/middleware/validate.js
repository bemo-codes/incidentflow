import { ApiError } from './errors.js'

export const validate = schema => (req, res, next) => {
  const result = schema.safeParse(req)
  if (!result.success) throw new ApiError(400, 'Invalid request')
  req.validated = { ...req.validated, ...result.data }
  next()
}
