import { redirect } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { CreateOrgForm } from '@/components/create-org-form'
import { getSession } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'New workspace · SocialHub' }

export default async function OnboardingPage() {
  if (!(await getSession())) redirect('/sign-in')
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <Card className="w-full max-w-sm">
        <h1 className="mb-1 text-lg font-semibold">Create a workspace</h1>
        <p className="mb-6 text-sm text-muted">
          A workspace holds your team, your connected pages and your posts. You will be its owner.
        </p>
        <CreateOrgForm />
      </Card>
    </main>
  )
}
