import { headers } from 'next/headers'
import { Card } from '@/components/ui/card'
import { getAuth } from '@/lib/auth'
import { requireAppContext } from '@/lib/session'

export const metadata = { title: 'Dashboard · SocialHub' }

export default async function DashboardPage() {
  const ctx = await requireAppContext()
  const { total } = await getAuth().api.listMembers({
    headers: await headers(),
    query: { organizationId: ctx.organization.id },
  })
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{ctx.organization.name}</h1>
        <p className="text-sm text-muted">Welcome, {ctx.user.name}.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <div className="text-sm text-muted">Your role</div>
          <div className="mt-1 text-xl font-semibold capitalize">{ctx.role}</div>
        </Card>
        <Card>
          <div className="text-sm text-muted">Members</div>
          <div className="mt-1 text-xl font-semibold">{total}</div>
        </Card>
      </div>
      <Card>
        <h2 className="font-medium">Publishing</h2>
        <p className="mt-1 text-sm text-muted">
          No social pages are connected, and nothing can be published yet. Facebook Page connection
          and publishing are not built; they come in later milestones.
        </p>
      </Card>
    </div>
  )
}
