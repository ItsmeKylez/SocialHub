import { randomBytes, randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { decrypt } from '@socialhub/crypto'
import { createPrismaClient, type PrismaClient } from '@socialhub/db'
import {
  deletePlatformUserData,
  disconnectAccount,
  listConnections,
  saveConnection,
} from './connections'

// Real PostgreSQL required (skipped without DATABASE_URL; CI sets it). Fake tokens only.
const url = process.env['DATABASE_URL']

describe.skipIf(!url)('connections service (real PostgreSQL)', () => {
  let db: PrismaClient
  const key = randomBytes(32)
  const orgIds: string[] = []
  const userIds: string[] = []

  beforeAll(() => {
    db = createPrismaClient(url as string)
  })
  afterAll(async () => {
    await db.organization.deleteMany({ where: { id: { in: orgIds } } })
    await db.user.deleteMany({ where: { id: { in: userIds } } })
    await db.$disconnect()
  })

  async function setup() {
    const user = await db.user.create({
      data: { id: randomUUID(), name: 'T', email: `${randomUUID()}@example.test` },
    })
    const org = await db.organization.create({
      data: { id: randomUUID(), name: 'O', slug: `o-${randomUUID()}`, createdAt: new Date() },
    })
    userIds.push(user.id)
    orgIds.push(org.id)
    return { user, org }
  }
  const identity = (externalId = 'fb-1') => ({
    externalId,
    displayName: 'Ann',
    accessToken: 'USER-TOKEN-PLAINTEXT',
    scopes: ['pages_show_list'],
    expiresAt: new Date(Date.now() + 86_400_000),
  })
  const targets = [
    { externalId: 'page-1', name: 'Beta', accessToken: 'PAGE-TOKEN-1' },
    { externalId: 'page-2', name: 'Alpha', accessToken: 'PAGE-TOKEN-2' },
  ]

  it('stores tokens only as ciphertext bound to the row id', async () => {
    const { user, org } = await setup()
    const { accountId, pageCount } = await saveConnection(
      { db, key },
      {
        organizationId: org.id,
        userId: user.id,
        platform: 'facebook',
        identity: identity(),
        targets,
      },
    )
    expect(pageCount).toBe(2)
    const acct = await db.socialAccount.findUniqueOrThrow({ where: { id: accountId } })
    expect(acct.accessTokenEnc).not.toContain('USER-TOKEN-PLAINTEXT')
    expect(decrypt(acct.accessTokenEnc, key, acct.id)).toBe('USER-TOKEN-PLAINTEXT')
    expect(() => decrypt(acct.accessTokenEnc, key, randomUUID())).toThrow()
    const page = await db.socialPage.findFirstOrThrow({
      where: { socialAccountId: accountId, externalId: 'page-1' },
    })
    expect(page.accessTokenEnc).not.toContain('PAGE-TOKEN-1')
    expect(decrypt(page.accessTokenEnc, key, page.id)).toBe('PAGE-TOKEN-1')
    // audit entry exists and contains no token
    const log = await db.auditLog.findFirstOrThrow({
      where: { organizationId: org.id, action: 'social.connect' },
    })
    expect(JSON.stringify(log)).not.toContain('TOKEN')
  })

  it('reconnecting updates the same rows instead of duplicating', async () => {
    const { user, org } = await setup()
    const input = {
      organizationId: org.id,
      userId: user.id,
      platform: 'facebook' as const,
      identity: identity(),
      targets,
    }
    const first = await saveConnection({ db, key }, input)
    const second = await saveConnection(
      { db, key },
      { ...input, identity: { ...identity(), accessToken: 'NEW-TOKEN' } },
    )
    expect(second.accountId).toBe(first.accountId)
    expect(await db.socialAccount.count({ where: { organizationId: org.id } })).toBe(1)
    expect(await db.socialPage.count({ where: { organizationId: org.id } })).toBe(2)
    const acct = await db.socialAccount.findUniqueOrThrow({ where: { id: first.accountId } })
    expect(decrypt(acct.accessTokenEnc, key, acct.id)).toBe('NEW-TOKEN')
  })

  it('listConnections is tenant-scoped, sorted, and never exposes token columns', async () => {
    const a = await setup()
    const b = await setup()
    await saveConnection(
      { db, key },
      {
        organizationId: a.org.id,
        userId: a.user.id,
        platform: 'facebook',
        identity: identity(),
        targets,
      },
    )
    const list = await listConnections(db, a.org.id)
    expect(list).toHaveLength(1)
    expect(list[0]!.pages.map((p) => p.name)).toEqual(['Alpha', 'Beta'])
    expect(JSON.stringify(list)).not.toMatch(/accessToken|Enc/)
    expect(await listConnections(db, b.org.id)).toEqual([])
  })

  it('disconnect only works inside the owning organization and cascades pages', async () => {
    const a = await setup()
    const b = await setup()
    const { accountId } = await saveConnection(
      { db, key },
      {
        organizationId: a.org.id,
        userId: a.user.id,
        platform: 'facebook',
        identity: identity(),
        targets,
      },
    )
    expect(
      await disconnectAccount(db, { organizationId: b.org.id, accountId, userId: b.user.id }),
    ).toBe(false)
    expect(await db.socialAccount.count({ where: { id: accountId } })).toBe(1)
    expect(
      await disconnectAccount(db, { organizationId: a.org.id, accountId, userId: a.user.id }),
    ).toBe(true)
    expect(await db.socialAccount.count({ where: { id: accountId } })).toBe(0)
    expect(await db.socialPage.count({ where: { socialAccountId: accountId } })).toBe(0)
  })

  it('data deletion removes a platform user across all organizations and nothing else', async () => {
    const a = await setup()
    const b = await setup()
    const ext = `fb-del-${randomUUID()}`
    for (const x of [a, b])
      await saveConnection(
        { db, key },
        {
          organizationId: x.org.id,
          userId: x.user.id,
          platform: 'facebook',
          identity: identity(ext),
          targets,
        },
      )
    await saveConnection(
      { db, key },
      {
        organizationId: a.org.id,
        userId: a.user.id,
        platform: 'facebook',
        identity: identity(`other-${ext}`),
        targets: [],
      },
    )
    expect(await deletePlatformUserData(db, 'facebook', ext)).toBe(2)
    expect(await db.socialAccount.count({ where: { externalId: ext } })).toBe(0)
    expect(await db.socialAccount.count({ where: { externalId: `other-${ext}` } })).toBe(1)
    expect(await deletePlatformUserData(db, 'facebook', ext)).toBe(0)
    const log = await db.auditLog.findFirst({
      where: { organizationId: a.org.id, action: 'social.data_deletion' },
    })
    expect(log).not.toBeNull()
  })
})
