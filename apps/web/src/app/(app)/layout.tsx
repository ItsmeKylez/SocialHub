import type { ReactNode } from 'react'
import { OrgSwitcher } from '@/components/org-switcher'
import { SidebarNav } from '@/components/sidebar-nav'
import { SignOutButton } from '@/components/sign-out-button'
import { requireAppContext } from '@/lib/session'

export const dynamic = 'force-dynamic'

export default async function AppLayout({ children }: { children: ReactNode }) {
  const ctx = await requireAppContext()
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 shrink-0 border-r border-border bg-surface p-4 md:block">
        <div className="mb-8 px-3 text-lg font-semibold tracking-tight">
          Social<span className="text-accent-2">Hub</span>
        </div>
        <SidebarNav />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border bg-surface px-4 py-3 md:px-8">
          <OrgSwitcher activeId={ctx.organization.id} organizations={ctx.organizations} />
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted sm:inline">{ctx.user.email}</span>
            <SignOutButton />
          </div>
        </header>
        <div className="border-b border-border bg-surface px-4 py-2 md:hidden">
          <SidebarNav horizontal />
        </div>
        <main className="flex-1 bg-background p-4 md:p-8">{children}</main>
      </div>
    </div>
  )
}
