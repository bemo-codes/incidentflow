export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function errors(err, req, res, next) {
  if (res.headersSent) return next(err)
  let error = new ApiError(500, 'Internal server error')
  if (err instanceof ApiError) error = err
  else if (err.code === 11000) error = new ApiError(409, 'Duplicate record')
  else if (err.name === 'VersionError') error = new ApiError(409, 'Record changed')
  else if (err.status === 413) error = new ApiError(413, 'Body too large')
  else if (err.status === 415) error = new ApiError(415, 'Unsupported content')
  else if (err.status === 400 || err.name === 'ValidationError') {
    error = new ApiError(400, 'Invalid request')
  }
  res.status(error.status).json({ error: error.message })
}
