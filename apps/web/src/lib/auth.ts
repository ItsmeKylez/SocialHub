import { createAuth, type Auth } from '@socialhub/auth'
import { createPrismaClient } from '@socialhub/db'
import { getEnv } from '@socialhub/shared'
import { getLogger } from './logger'

// Built lazily so `next build` does not need runtime secrets. Env is validated by zod (task 7).
let instance: Auth | undefined
export function getAuth(): Auth {
  if (!instance) {
    const env = getEnv()
    instance = createAuth({
      db: createPrismaClient(env.DATABASE_URL),
      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.BETTER_AUTH_URL,
    })
    getLogger().info({ baseURL: env.BETTER_AUTH_URL }, 'auth initialised')
  }
  return instance
}
