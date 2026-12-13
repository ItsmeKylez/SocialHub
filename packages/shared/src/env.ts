import { z } from 'zod'

/**
 * Validated server environment. Call `getEnv()` lazily (never at import time) so `next build`
 * does not need runtime secrets. Errors name the variables but never print their values.
 */
const serverSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z
    .string()
    .min(1)
    .regex(/^postgres(ql)?:\/\//, 'must be a postgres:// URL'),
  BETTER_AUTH_SECRET: z.string().min(32, 'must be at least 32 characters'),
  BETTER_AUTH_URL: z.url(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  /** base64 of 32 random bytes (`openssl rand -base64 32`). Optional until tokens are stored (M2). */
  TOKEN_ENCRYPTION_KEY: z
    .string()
    .refine((v) => Buffer.from(v, 'base64').length === 32, 'must be base64 of exactly 32 bytes')
    .optional(),
  /** Meta (Facebook) app. All three are needed for the Facebook connection to be available. */
  META_APP_ID: z.string().regex(/^\d+$/, 'must be the numeric app id').optional(),
  META_APP_SECRET: z.string().min(16, 'looks too short for an app secret').optional(),
  /** e.g. v25.0, read from the Meta app dashboard (K-025). */
  META_GRAPH_API_VERSION: z
    .string()
    .regex(/^v\d+\.\d+$/, 'must look like v25.0')
    .optional(),
})

export type ServerEnv = z.infer<typeof serverSchema>

export function parseEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverSchema.safeParse(source)
  if (!result.success) {
    const lines = result.error.issues.map(
      (i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`,
    )
    throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`)
  }
  return result.data
}

let cached: ServerEnv | undefined
export function getEnv(): ServerEnv {
  cached ??= parseEnv(process.env)
  return cached
}

/** Worker environment: no web/auth secrets. REDIS_URL is required here, unlike in the web app. */
const workerSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  REDIS_URL: z.string().regex(/^rediss?:\/\//, 'must be a redis:// or rediss:// URL'),
  LOG_LEVEL: serverSchema.shape.LOG_LEVEL,
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
})

export type WorkerEnv = z.infer<typeof workerSchema>

export function parseWorkerEnv(source: Record<string, string | undefined>): WorkerEnv {
  const result = workerSchema.safeParse(source)
  if (!result.success) {
    const lines = result.error.issues.map(
      (i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`,
    )
    throw new Error(`Invalid worker environment configuration:\n${lines.join('\n')}`)
  }
  return result.data
}
