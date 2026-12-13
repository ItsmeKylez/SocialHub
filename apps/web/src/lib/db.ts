import { createPrismaClient, type PrismaClient } from '@socialhub/db'
import { getEnv } from '@socialhub/shared'

// One Prisma client (one connection pool) per server process, created lazily.
let instance: PrismaClient | undefined
export function getDb(): PrismaClient {
  instance ??= createPrismaClient(getEnv().DATABASE_URL)
  return instance
}
