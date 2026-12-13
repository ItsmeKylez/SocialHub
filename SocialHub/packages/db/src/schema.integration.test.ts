import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createPrismaClient, Prisma, type PrismaClient } from './index'

// Integration tests need a real PostgreSQL with the migrations applied.
// They are skipped (and reported as skipped) when DATABASE_URL is not set; CI must set it.
const url = process.env['DATABASE_URL']

describe.skipIf(!url)('schema constraints (real PostgreSQL)', () => {
  let db: PrismaClient
  const now = () => new Date()
  const id = () => randomUUID()

  beforeAll(() => {
    db = createPrismaClient(url as string)
  })
  afterAll(async () => {
    await db.$disconnect()
  })

  async function mkUser(email = `${id()}@example.test`) {
    return db.user.create({ data: { id: id(), name: 'T', email } })
  }
  async function mkOrg() {
    return db.organization.create({
      data: { id: id(), name: 'Org', slug: `org-${id()}`, createdAt: now() },
    })
  }

  it('rejects duplicate user emails', async () => {
    const u = await mkUser()
    await expect(mkUser(u.email)).rejects.toMatchObject({ code: 'P2002' })
    await db.user.delete({ where: { id: u.id } })
  })

  it('rejects duplicate organization slugs', async () => {
    const o = await mkOrg()
    await expect(
      db.organization.create({ data: { id: id(), name: 'X', slug: o.slug, createdAt: now() } }),
    ).rejects.toMatchObject({ code: 'P2002' })
    await db.organization.delete({ where: { id: o.id } })
  })

  it('rejects duplicate session tokens', async () => {
    const u = await mkUser()
    const token = id()
    const data = { token, userId: u.id, expiresAt: new Date(Date.now() + 60_000) }
    await db.session.create({ data: { id: id(), ...data } })
    await expect(db.session.create({ data: { id: id(), ...data } })).rejects.toMatchObject({
      code: 'P2002',
    })
    await db.user.delete({ where: { id: u.id } })
  })

  it('defaults member role to least privilege (viewer) and blocks double membership', async () => {
    const [u, o] = await Promise.all([mkUser(), mkOrg()])
    const m = await db.member.create({
      data: { id: id(), organizationId: o.id, userId: u.id, createdAt: now() },
    })
    expect(m.role).toBe('viewer')
    await expect(
      db.member.create({
        data: { id: id(), organizationId: o.id, userId: u.id, createdAt: now() },
      }),
    ).rejects.toMatchObject({ code: 'P2002' })
    await db.organization.delete({ where: { id: o.id } })
    await db.user.delete({ where: { id: u.id } })
  })

  it('deleting an organization cascades members/invitations but keeps audit rows', async () => {
    const [u, o] = await Promise.all([mkUser(), mkOrg()])
    await db.member.create({
      data: { id: id(), organizationId: o.id, userId: u.id, role: 'owner', createdAt: now() },
    })
    await db.invitation.create({
      data: {
        id: id(),
        organizationId: o.id,
        email: 'a@example.test',
        inviterId: u.id,
        expiresAt: new Date(Date.now() + 60_000),
      },
    })
    const log = await db.auditLog.create({
      data: { organizationId: o.id, actorUserId: u.id, action: 'org.test' },
    })
    await db.organization.delete({ where: { id: o.id } })
    expect(await db.member.count({ where: { organizationId: o.id } })).toBe(0)
    expect(await db.invitation.count({ where: { organizationId: o.id } })).toBe(0)
    const kept = await db.auditLog.findUniqueOrThrow({ where: { id: log.id } })
    expect(kept.organizationId).toBeNull()
    expect(kept.actorUserId).toBe(u.id)
    await db.auditLog.delete({ where: { id: log.id } })
    await db.user.delete({ where: { id: u.id } })
  })

  it('deleting a user cascades sessions/accounts/memberships and nulls the audit actor', async () => {
    const [u, o] = await Promise.all([mkUser(), mkOrg()])
    await db.session.create({
      data: { id: id(), token: id(), userId: u.id, expiresAt: new Date(Date.now() + 60_000) },
    })
    await db.account.create({
      data: { id: id(), accountId: u.id, providerId: 'credential', userId: u.id },
    })
    await db.member.create({
      data: { id: id(), organizationId: o.id, userId: u.id, createdAt: now() },
    })
    const log = await db.auditLog.create({
      data: { organizationId: o.id, actorUserId: u.id, action: 'user.test' },
    })
    await db.user.delete({ where: { id: u.id } })
    expect(await db.session.count({ where: { userId: u.id } })).toBe(0)
    expect(await db.account.count({ where: { userId: u.id } })).toBe(0)
    expect(await db.member.count({ where: { userId: u.id } })).toBe(0)
    const kept = await db.auditLog.findUniqueOrThrow({ where: { id: log.id } })
    expect(kept.actorUserId).toBeNull()
    expect(kept.organizationId).toBe(o.id)
    await db.organization.delete({ where: { id: o.id } })
  })

  it('audit log ids are UUID v7 and JSON metadata round-trips', async () => {
    const log = await db.auditLog.create({
      data: { action: 'meta.test', metadata: { a: 1, nested: { ok: true } } },
    })
    expect(log.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(log.metadata).toEqual({ a: 1, nested: { ok: true } })
    await db.auditLog.delete({ where: { id: log.id } })
  })

  it('exposes every expected model in the generated client', () => {
    expect(Object.values(Prisma.ModelName).sort()).toEqual(
      [
        'Account',
        'AuditLog',
        'Invitation',
        'Member',
        'Organization',
        'Session',
        'User',
        'Verification',
      ].sort(),
    )
  })
})
