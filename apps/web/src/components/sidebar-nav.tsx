'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Link2, LayoutDashboard, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

// Only pages that exist. Publishing features are added to this list as they are built (M2+).
const items = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/connections', label: 'Connections', icon: Link2 },
  { href: '/members', label: 'Members', icon: Users },
]

export function SidebarNav({ horizontal = false }: { horizontal?: boolean }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Main" className={horizontal ? 'flex gap-1 overflow-x-auto' : 'space-y-1'}>
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              horizontal ? 'gap-2 px-2.5' : 'gap-3 px-3',
              'flex items-center rounded-lg py-2 text-sm transition-colors',
              active
                ? 'bg-accent/15 text-accent-2'
                : 'text-muted hover:bg-surface-2 hover:text-foreground',
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
