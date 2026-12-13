import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from './generated/client'

export { PrismaClient, Prisma } from './generated/client'
export type {
  User,
  Session,
  Account,
  Organization,
  Member,
  Invitation,
  AuditLog,
  SocialAccount,
  SocialPage,
} from './generated/client'

/**
 * Creates a Prisma client over the node-postgres driver adapter (required by Prisma 7).
 * The connection string is always passed in explicitly; this package never reads process.env,
 * so config validation lives in one place (packages/shared, later task).
 */
export function createPrismaClient(connectionString: string): PrismaClient {
  if (!connectionString) throw new Error('createPrismaClient: connection string is required')
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) })
}
