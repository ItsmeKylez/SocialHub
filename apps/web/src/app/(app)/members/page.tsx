import { headers } from 'next/headers'
import { Card } from '@/components/ui/card'
import { getAuth } from '@/lib/auth'
import { requireAppContext } from '@/lib/session'

export const metadata = { title: 'Members · SocialHub' }

export default async function MembersPage() {
  const ctx = await requireAppContext()
  const { members } = await getAuth().api.listMembers({
    headers: await headers(),
    query: { organizationId: ctx.organization.id },
  })
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Members</h1>
        <p className="text-sm text-muted">People with access to {ctx.organization.name}.</p>
      </div>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3">{m.user.name}</td>
                <td className="px-4 py-3 text-muted">{m.user.email}</td>
                <td className="px-4 py-3 capitalize">{m.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="text-sm text-muted">
        Inviting people and changing roles are not available yet (they need e-mail delivery).
      </p>
    </div>
  )
}
