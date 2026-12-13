import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { organization } from 'better-auth/plugins'
import type { PrismaClient } from '@socialhub/db'
import { ac, roles } from './rbac'

export { ac, roles, statements, can, isRoleName, ROLE_NAMES } from './rbac'
export type { RoleName, Resource, Action } from './rbac'

export interface CreateAuthOptions {
  db: PrismaClient
  /** At least 32 characters. Never hard-code; comes from BETTER_AUTH_SECRET. */
  secret: string
  /** Public origin of the web app, e.g. https://app.example.com */
  baseURL: string
  /** Extra origins allowed to call the auth API (default: baseURL only). */
  trustedOrigins?: string[]
}

/**
 * Builds the Better Auth instance. Config is passed in explicitly (this package never reads
 * process.env; env validation arrives with M1 task 7).
 *
 * Email + password only for now. Email verification is OFF because no mail provider exists yet;
 * it must be enabled together with a mailer before production (KNOWN_ISSUES).
 */
export function createAuth(opts: CreateAuthOptions) {
  if (opts.secret.length < 32) throw new Error('createAuth: secret must be at least 32 characters')
  return betterAuth({
    secret: opts.secret,
    baseURL: opts.baseURL,
    trustedOrigins: opts.trustedOrigins ?? [opts.baseURL],
    database: prismaAdapter(opts.db, { provider: 'postgresql' }),
    emailAndPassword: { enabled: true, minPasswordLength: 12, autoSignIn: true },
    plugins: [organization({ ac, roles, creatorRole: 'owner' })],
  })
}

export type Auth = ReturnType<typeof createAuth>
