import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getAuth } from './auth'

/** Current session or null. Server-side only; reads the request cookies. */
export async function getSession() {
  return getAuth().api.getSession({ headers: await headers() })
}

export interface AppContext {
  user: { id: string; name: string; email: string }
  organization: { id: string; name: string; slug: string }
  organizations: { id: string; name: string }[]
  role: string
}

/**
 * Guard for every page inside the app shell: signed in, and a member of an active organization.
 * Redirects to /sign-in or /onboarding otherwise. Authorization still happens again in each
 * server action / API; this guard is for navigation, not the security boundary.
 */
export async function requireAppContext(): Promise<AppContext> {
  const auth = getAuth()
  const h = await headers()
  const session = await auth.api.getSession({ headers: h })
  if (!session) redirect('/sign-in')

  let orgId = session.session.activeOrganizationId ?? null
  const orgs = await auth.api.listOrganizations({ headers: h })
  if (!orgId || !orgs.some((o) => o.id === orgId)) {
    const first = orgs[0]
    if (!first) redirect('/onboarding')
    await auth.api.setActiveOrganization({ headers: h, body: { organizationId: first.id } })
    orgId = first.id
  }
  const organization = orgs.find((o) => o.id === orgId)
  if (!organization) redirect('/onboarding')
  const member = await auth.api.getActiveMember({ headers: h })
  return {
    user: { id: session.user.id, name: session.user.name, email: session.user.email },
    organization: { id: organization.id, name: organization.name, slug: organization.slug },
    organizations: orgs.map((o) => ({ id: o.id, name: o.name })),
    role: member?.role ?? 'viewer',
  }
}
