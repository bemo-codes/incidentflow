import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'

// Exercise the Express stack without opening a network listener.
export function inject(app, url, { method = 'GET', body, headers } = {}) {
  return new Promise((resolve, reject) => {
    const socket = new Socket()
    Object.defineProperty(socket, 'remoteAddress', { value: '127.0.0.1' })
    const req = new IncomingMessage(socket)
    req.method = method
    req.url = url
    req.headers = { ...headers }
    if (body !== undefined) {
      const data = typeof body === 'string' ? body : JSON.stringify(body)
      req.headers['content-type'] = 'application/json'
      req.headers['content-length'] = String(Buffer.byteLength(data))
      req.push(Buffer.from(data))
    }
    req.push(null)
    const res = new ServerResponse(req)
    res.end = data => {
      try {
        resolve({ status: res.statusCode, headers: res.getHeaders(), body: JSON.parse(data) })
      } catch (error) {
        reject(error)
      }
    }
    app(req, res, reject)
  })
}
