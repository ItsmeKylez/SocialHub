import { getAuth } from './auth'

export interface ApiContext {
  userId: string
  organizationId: string
  role: string
}

/** Session + active organization + role for route handlers; null when not signed in / no org. */
export async function getApiContext(headers: Headers): Promise<ApiContext | null> {
  const auth = getAuth()
  const session = await auth.api.getSession({ headers })
  const organizationId = session?.session.activeOrganizationId
  if (!session || !organizationId) return null
  const member = await auth.api.getActiveMember({ headers })
  if (!member) return null
  return { userId: session.user.id, organizationId, role: member.role }
}
