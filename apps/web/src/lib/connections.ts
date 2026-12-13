import { randomUUID } from 'node:crypto'
import { encrypt } from '@socialhub/crypto'
import type { PrismaClient } from '@socialhub/db'
import type { ConnectedIdentity, PlatformId, PublishTarget } from '@socialhub/platform-core'

/**
 * Persistence for connected social accounts and Pages. Framework-free so it can be tested against a
 * real database. Rules: tokens are stored only as AES-256-GCM ciphertext bound (AAD) to the row id;
 * every query is scoped by organizationId; nothing here ever selects or returns a token column.
 */

interface Deps {
  db: PrismaClient
  key: Buffer
}

export interface SaveConnectionInput {
  organizationId: string
  userId: string
  platform: PlatformId
  identity: ConnectedIdentity
  targets: PublishTarget[]
}

export async function saveConnection(deps: Deps, input: SaveConnectionInput) {
  const { db, key } = deps
  const { organizationId, userId, platform, identity, targets } = input
  return db.$transaction(async (tx) => {
    const acctKey = {
      organizationId_platform_externalId: {
        organizationId,
        platform,
        externalId: identity.externalId,
      },
    }
    const existing = await tx.socialAccount.findUnique({ where: acctKey, select: { id: true } })
    const accountId = existing?.id ?? randomUUID()
    const acctData = {
      connectedByUserId: userId,
      displayName: identity.displayName ?? null,
      status: 'active',
      scopes: identity.scopes.join(' '),
      accessTokenEnc: encrypt(identity.accessToken, key, accountId),
      tokenExpiresAt: identity.expiresAt ?? null,
    }
    await tx.socialAccount.upsert({
      where: acctKey,
      create: {
        id: accountId,
        organizationId,
        platform,
        externalId: identity.externalId,
        ...acctData,
      },
      update: acctData,
    })
    for (const t of targets) {
      const pageKey = {
        organizationId_platform_externalId: { organizationId, platform, externalId: t.externalId },
      }
      const ex = await tx.socialPage.findUnique({ where: pageKey, select: { id: true } })
      const pageId = ex?.id ?? randomUUID()
      const pageData = {
        socialAccountId: accountId,
        name: t.name,
        status: 'active',
        accessTokenEnc: encrypt(t.accessToken, key, pageId),
        lastCheckedAt: new Date(),
      }
      await tx.socialPage.upsert({
        where: pageKey,
        create: { id: pageId, organizationId, platform, externalId: t.externalId, ...pageData },
        update: pageData,
      })
    }
    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: userId,
        action: 'social.connect',
        targetType: 'social_account',
        targetId: accountId,
        metadata: { platform, pages: targets.length },
      },
    })
    return { accountId, pageCount: targets.length }
  })
}

export interface ConnectionView {
  id: string
  platform: string
  displayName: string | null
  status: string
  createdAt: Date
  pages: { id: string; name: string; status: string }[]
}

/** Token columns are deliberately not selected. */
export async function listConnections(db: PrismaClient, organizationId: string) {
  const rows = await db.socialAccount.findMany({
    where: { organizationId },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      platform: true,
      displayName: true,
      status: true,
      createdAt: true,
      pages: { select: { id: true, name: true, status: true }, orderBy: { name: 'asc' } },
    },
  })
  return rows satisfies ConnectionView[]
}

/** Deletes an account (and its Pages, by cascade) only if it belongs to the organization. */
export async function disconnectAccount(
  db: PrismaClient,
  input: { organizationId: string; accountId: string; userId: string },
): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const { count } = await tx.socialAccount.deleteMany({
      where: { id: input.accountId, organizationId: input.organizationId },
    })
    if (count === 0) return false
    await tx.auditLog.create({
      data: {
        organizationId: input.organizationId,
        actorUserId: input.userId,
        action: 'social.disconnect',
        targetType: 'social_account',
        targetId: input.accountId,
      },
    })
    return true
  })
}

/** Data-deletion callback: removes every connection made by this platform user, in all organizations. */
export async function deletePlatformUserData(
  db: PrismaClient,
  platform: PlatformId,
  externalId: string,
): Promise<number> {
  return db.$transaction(async (tx) => {
    const accounts = await tx.socialAccount.findMany({
      where: { platform, externalId },
      select: { id: true, organizationId: true },
    })
    if (accounts.length === 0) return 0
    await tx.socialAccount.deleteMany({ where: { id: { in: accounts.map((a) => a.id) } } })
    for (const a of accounts) {
      await tx.auditLog.create({
        data: {
          organizationId: a.organizationId,
          action: 'social.data_deletion',
          targetType: 'social_account',
          targetId: a.id,
          metadata: { platform },
        },
      })
    }
    return accounts.length
  })
}
