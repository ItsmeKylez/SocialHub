import { revalidatePath } from 'next/cache'
import { can } from '@socialhub/auth'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { disconnectAccount, listConnections } from '@/lib/connections'
import { getDb } from '@/lib/db'
import { getFacebookSetup } from '@/lib/facebook'
import { requireAppContext } from '@/lib/session'

export const metadata = { title: 'Connections · SocialHub' }

const ERRORS: Record<string, string> = {
  forbidden: 'Your role is not allowed to connect accounts.',
  not_configured: 'Facebook is not configured on this server yet.',
  state: 'The sign-in check failed or expired. Please try again.',
  denied: 'Facebook access was cancelled.',
  invalid: 'Facebook returned an incomplete response. Please try again.',
  facebook: 'Facebook could not be connected. Please try again later.',
}

async function disconnect(formData: FormData) {
  'use server'
  const ctx = await requireAppContext()
  if (!can(ctx.role, 'socialPage', 'disconnect')) return
  const accountId = String(formData.get('accountId') ?? '')
  if (!accountId) return
  await disconnectAccount(getDb(), {
    organizationId: ctx.organization.id,
    accountId,
    userId: ctx.user.id,
  })
  revalidatePath('/connections')
}

export default async function ConnectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; connected?: string }>
}) {
  const ctx = await requireAppContext()
  const sp = await searchParams
  const accounts = await listConnections(getDb(), ctx.organization.id)
  const configured = getFacebookSetup() !== null
  const canConnect = can(ctx.role, 'socialPage', 'connect')
  const canDisconnect = can(ctx.role, 'socialPage', 'disconnect')
  const error = sp.error ? ERRORS[sp.error] : undefined
  const connected = sp.connected && /^\d{1,4}$/.test(sp.connected) ? Number(sp.connected) : null

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Connections</h1>
        <p className="text-sm text-muted">Facebook Pages connected to {ctx.organization.name}.</p>
      </div>
      {error ? (
        <p role="alert" className="rounded-lg border border-border bg-surface-2 p-3 text-sm">
          {error}
        </p>
      ) : null}
      {connected !== null ? (
        <p role="status" className="rounded-lg border border-border bg-surface-2 p-3 text-sm">
          Connected. {connected} Page{connected === 1 ? '' : 's'} found.
        </p>
      ) : null}
      <Card className="space-y-3">
        <h2 className="font-medium">Facebook</h2>
        {!configured ? (
          <p className="text-sm text-muted">
            Not configured: the Meta app settings are missing on the server, so connecting is
            unavailable.
          </p>
        ) : canConnect ? (
          <a
            href="/api/connections/facebook/start"
            className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-2 hover:text-zinc-950"
          >
            Connect Facebook
          </a>
        ) : (
          <p className="text-sm text-muted">Only owners and admins can connect accounts.</p>
        )}
      </Card>
      {accounts.length === 0 ? (
        <p className="text-sm text-muted">Nothing connected yet.</p>
      ) : (
        accounts.map((a) => (
          <Card key={a.id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-medium">{a.displayName ?? 'Facebook account'}</div>
                <div className="text-xs capitalize text-muted">
                  {a.platform} · {a.status.replace('_', ' ')}
                </div>
              </div>
              {canDisconnect ? (
                <form action={disconnect}>
                  <input type="hidden" name="accountId" value={a.id} />
                  <Button type="submit" variant="secondary" size="sm">
                    Disconnect
                  </Button>
                </form>
              ) : null}
            </div>
            {a.pages.length === 0 ? (
              <p className="text-sm text-muted">No Pages available for this account.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {a.pages.map((p) => (
                  <li key={p.id} className="flex justify-between py-2">
                    <span>{p.name}</span>
                    <span className="text-muted capitalize">{p.status.replace('_', ' ')}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))
      )}
    </div>
  )
}
