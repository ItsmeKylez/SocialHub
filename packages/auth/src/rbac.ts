import { createAccessControl } from 'better-auth/plugins/access'

/**
 * SocialHub RBAC policy (M1 task 5). Single source of truth for what each role may do.
 *
 * `organization`, `member` and `invitation` are enforced by Better Auth's organization plugin today.
 * `socialPage`, `post` and `media` are POLICY ONLY: those features do not exist yet (M2+), so nothing
 * enforces them until the feature code calls `can()`. Listing them now fixes the role model early.
 */
export const statements = {
  organization: ['update', 'delete'],
  member: ['create', 'update', 'delete'],
  invitation: ['create', 'cancel'],
  socialPage: ['view', 'connect', 'disconnect'],
  post: ['view', 'create', 'edit', 'delete', 'publish'],
  media: ['view', 'upload', 'delete'],
} as const

export const ac = createAccessControl(statements)

export const ROLE_NAMES = ['owner', 'admin', 'editor', 'viewer'] as const
export type RoleName = (typeof ROLE_NAMES)[number]

export const roles = {
  owner: ac.newRole({
    organization: ['update', 'delete'],
    member: ['create', 'update', 'delete'],
    invitation: ['create', 'cancel'],
    socialPage: ['view', 'connect', 'disconnect'],
    post: ['view', 'create', 'edit', 'delete', 'publish'],
    media: ['view', 'upload', 'delete'],
  }),
  // Everything except deleting the organization.
  admin: ac.newRole({
    organization: ['update'],
    member: ['create', 'update', 'delete'],
    invitation: ['create', 'cancel'],
    socialPage: ['view', 'connect', 'disconnect'],
    post: ['view', 'create', 'edit', 'delete', 'publish'],
    media: ['view', 'upload', 'delete'],
  }),
  // Day-to-day publishing; cannot manage people, connections or the organization.
  editor: ac.newRole({
    socialPage: ['view'],
    post: ['view', 'create', 'edit', 'delete', 'publish'],
    media: ['view', 'upload', 'delete'],
  }),
  // Read-only.
  viewer: ac.newRole({
    socialPage: ['view'],
    post: ['view'],
    media: ['view'],
  }),
}

export type Resource = keyof typeof statements
export type Action<R extends Resource> = (typeof statements)[R][number]

export function isRoleName(value: string): value is RoleName {
  return (ROLE_NAMES as readonly string[]).includes(value)
}

/**
 * Pure permission check. `role` is the stored Member.role string; Better Auth may store several roles
 * comma-separated, in which case access is granted if ANY listed role allows it. Unknown role names
 * grant nothing (fail closed).
 */
export function can<R extends Resource>(
  role: string | null | undefined,
  resource: R,
  action: Action<R>,
): boolean {
  if (!role) return false
  return role
    .split(',')
    .map((r) => r.trim())
    .filter(isRoleName)
    .some((r) => {
      const allowed = (roles[r].statements as Record<string, readonly string[] | undefined>)[
        resource
      ]
      return allowed?.includes(action) ?? false
    })
}
