import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createPrismaClient, type PrismaClient } from '@socialhub/db'
import { createAuth, type Auth } from './index'

// Needs a real PostgreSQL with migrations applied; skipped when DATABASE_URL is unset (CI must set it).
const url = process.env['DATABASE_URL']
const PASSWORD = 'correct-horse-battery-staple'

describe.skipIf(!url)('Better Auth + organization RBAC (real PostgreSQL)', () => {
  let db: PrismaClient
  let auth: Auth
  const createdUsers: string[] = []
  const createdOrgs: string[] = []

  beforeAll(() => {
    db = createPrismaClient(url as string)
    auth = createAuth({
      db,
      secret: 'test-secret-test-secret-test-secret-123',
      baseURL: 'http://localhost:3000',
    })
  })
  afterAll(async () => {
    await db.organization.deleteMany({ where: { id: { in: createdOrgs } } })
    await db.user.deleteMany({ where: { id: { in: createdUsers } } })
    await db.$disconnect()
  })

  async function signUp() {
    const email = `${randomUUID()}@example.test`
    const res = await auth.api.signUpEmail({
      body: { email, password: PASSWORD, name: 'Test User' },
      returnHeaders: true,
    })
    createdUsers.push(res.response.user.id)
    const cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(';')[0])
      .join('; ')
    return { id: res.response.user.id, email, headers: new Headers({ cookie }) }
  }

  it('hashes passwords (never stores plaintext) and creates a session', async () => {
    const u = await signUp()
    const acct = await db.account.findFirstOrThrow({ where: { userId: u.id } })
    expect(acct.providerId).toBe('credential')
    expect(acct.password).toBeTruthy()
    expect(acct.password).not.toContain(PASSWORD)
    const session = await auth.api.getSession({ headers: u.headers })
    expect(session?.user.id).toBe(u.id)
  })

  it('rejects short passwords and duplicate emails', async () => {
    await expect(
      auth.api.signUpEmail({
        body: { email: `${randomUUID()}@example.test`, password: 'short', name: 'x' },
      }),
    ).rejects.toMatchObject({ status: 'BAD_REQUEST' })
    const u = await signUp()
    await expect(
      auth.api.signUpEmail({ body: { email: u.email, password: PASSWORD, name: 'x' } }),
    ).rejects.toBeTruthy()
  })

  it('wrong password does not sign in', async () => {
    const u = await signUp()
    await expect(
      auth.api.signInEmail({ body: { email: u.email, password: 'wrong-wrong-wrong-wrong' } }),
    ).rejects.toBeTruthy()
  })

  it('org creator becomes owner; role permissions are enforced server-side', async () => {
    const owner = await signUp()
    const org = await auth.api.createOrganization({
      body: { name: 'Acme', slug: `acme-${randomUUID()}` },
      headers: owner.headers,
    })
    createdOrgs.push(org.id)
    const ownerMember = await db.member.findFirstOrThrow({
      where: { organizationId: org.id, userId: owner.id },
    })
    expect(ownerMember.role).toBe('owner')

    // Add an editor and a viewer directly (invitation email flow needs a mailer; later task).
    const editor = await signUp()
    const viewer = await signUp()
    await auth.api.addMember({
      body: { organizationId: org.id, userId: editor.id, role: 'editor' },
    })
    await auth.api.addMember({
      body: { organizationId: org.id, userId: viewer.id, role: 'viewer' },
    })

    const check = (headers: Headers, permissions: Record<string, string[]>) =>
      auth.api.hasPermission({ headers, body: { organizationId: org.id, permissions } as never })

    expect((await check(owner.headers, { organization: ['delete'] })).success).toBe(true)
    expect((await check(editor.headers, { post: ['publish'] })).success).toBe(true)
    expect((await check(editor.headers, { member: ['create'] })).success).toBe(false)
    expect((await check(viewer.headers, { post: ['view'] })).success).toBe(true)
    expect((await check(viewer.headers, { post: ['create'] })).success).toBe(false)

    // Real endpoint enforcement: an editor must NOT be able to invite; the owner can.
    await expect(
      auth.api.createInvitation({
        body: { organizationId: org.id, email: `${randomUUID()}@example.test`, role: 'viewer' },
        headers: editor.headers,
      }),
    ).rejects.toMatchObject({ status: 'FORBIDDEN' })
    const inv = await auth.api.createInvitation({
      body: { organizationId: org.id, email: `${randomUUID()}@example.test`, role: 'viewer' },
      headers: owner.headers,
    })
    expect(inv.status).toBe('pending')
  })

  it('a user outside the organization has no permissions in it', async () => {
    const owner = await signUp()
    const org = await auth.api.createOrganization({
      body: { name: 'Solo', slug: `solo-${randomUUID()}` },
      headers: owner.headers,
    })
    createdOrgs.push(org.id)
    const outsider = await signUp()
    await expect(
      auth.api.hasPermission({
        headers: outsider.headers,
        body: { organizationId: org.id, permissions: { post: ['view'] } } as never,
      }),
    ).rejects.toMatchObject({ status: 'UNAUTHORIZED' })
  })
})
