import { Card } from '@/components/ui/card'

export const metadata = { title: 'Data deletion · SocialHub' }

export default async function DataDeletionPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>
}) {
  const { code } = await searchParams
  return (
    <main className="mx-auto max-w-xl p-6">
      <Card>
        <h1 className="text-xl font-semibold">Data deletion</h1>
        <p className="mt-2 text-sm text-muted">
          When Facebook sends us a data deletion request, we remove the Facebook connection and the
          stored Page access for that Facebook account immediately.
        </p>
        {code ? (
          <p className="mt-3 text-sm">
            Confirmation code: <code className="text-accent-2">{code.slice(0, 64)}</code>
          </p>
        ) : null}
      </Card>
    </main>
  )
}
