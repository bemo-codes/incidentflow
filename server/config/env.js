import { z } from 'zod'

const schema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\/[^\s/]+/),
  JWT_SECRET: z.string().trim().min(32),
  JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d{0,4}[smhd]$/).default('1h'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development')
})

export function parseEnv(env) {
  const result = schema.safeParse(env)
  if (!result.success) {
    throw new Error('Invalid settings for ' + result.error.issues.map(i => i.path[0]).join(', '))
  }
  return result.data
}
