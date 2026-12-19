import { z } from 'zod'
import { severities, statuses } from '../utils/transitions.js'

const text = max => z.string().trim().min(1).max(max)
const fields = z.strictObject({
  title: text(150), description: text(5000), service: text(100), severity: z.enum(severities)
})
const params = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) })
export const byId = z.object({ params })
export const create = z.object({ body: fields })
const positive = max => z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.number().int().max(max))
export const list = z.object({
  query: z.strictObject({
    search: text(100).optional(),
    status: z.enum(statuses).optional(),
    severity: z.enum(severities).optional(),
    page: positive(10000).default(1),
    limit: positive(100).default(20),
    sort: z.enum(['newest', 'oldest']).default('newest')
  })
})
export const update = z.object({
  params,
  body: fields.partial().extend({
    status: z.enum(statuses), resolutionNotes: text(2000)
  }).partial().refine(data => Object.keys(data).length > 0 && (!data.resolutionNotes || data.status))
})
