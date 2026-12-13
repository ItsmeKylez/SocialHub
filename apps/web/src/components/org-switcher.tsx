'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'

export function OrgSwitcher({
  activeId,
  organizations,
}: {
  activeId: string
  organizations: { id: string; name: string }[]
}) {
  const router = useRouter()

  async function onChange(organizationId: string) {
    if (organizationId === activeId) return
    await authClient.organization.setActive({ organizationId })
    router.refresh()
  }

  return (
    <div className="flex items-center gap-3">
      <label htmlFor="org-switcher" className="sr-only">
        Workspace
      </label>
      <select
        id="org-switcher"
        value={activeId}
        onChange={(e) => void onChange(e.target.value)}
        className="h-9 max-w-40 sm:max-w-56 rounded-lg border border-border bg-surface-2 px-3 text-sm"
      >
        {organizations.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
      <Link href="/onboarding" className="whitespace-nowrap text-sm text-accent-2 hover:underline">
        New workspace
      </Link>
    </div>
  )
}
