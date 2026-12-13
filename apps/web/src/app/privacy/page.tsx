import { Card } from '@/components/ui/card'

export const metadata = { title: 'Privacy policy · SocialHub' }
export const dynamic = 'force-dynamic'

export default function PrivacyPage() {
  const contact = process.env.PRIVACY_CONTACT_EMAIL?.trim()
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <Card>
        <h1 className="text-xl font-semibold">Privacy policy</h1>
        <p className="mt-2 text-sm text-muted">
          SocialHub is a tool for managing and publishing to social media accounts you control. This
          page describes what data it stores and how to have it deleted.
        </p>

        <h2 className="mt-5 font-medium">Data we store</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>Your account: name, email address, hashed password, and session records.</li>
          <li>Your workspaces, memberships and roles.</li>
          <li>
            When you connect Facebook: your Facebook user ID and name, the Facebook Pages you manage
            (ID, name), and the access tokens needed to act on those Pages. Tokens are stored
            encrypted and are never shown in the interface or written to logs.
          </li>
        </ul>

        <h2 className="mt-5 font-medium">How we use it</h2>
        <p className="mt-2 text-sm text-muted">
          Only to provide the features you use, such as listing your connected Pages. We do not sell
          your data and do not use Facebook data for advertising or profiling.
        </p>

        <h2 className="mt-5 font-medium">Deleting your data</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>
            Disconnect a Facebook account on the Connections page to delete its stored tokens and
            Pages.
          </li>
          <li>
            Remove SocialHub in your Facebook settings (Settings, Apps and Websites). Facebook then
            notifies us and we delete that Facebook user&apos;s connections. See the{' '}
            <a className="text-accent-2 underline" href="/data-deletion">
              data deletion page
            </a>
            .
          </li>
          <li>To delete your SocialHub account itself, contact us below.</li>
        </ul>

        <h2 className="mt-5 font-medium">Contact</h2>
        <p className="mt-2 text-sm text-muted">
          {contact ? (
            <a className="text-accent-2 underline" href={`mailto:${contact}`}>
              {contact}
            </a>
          ) : (
            'Contact address not configured yet (set PRIVACY_CONTACT_EMAIL).'
          )}
        </p>
      </Card>
    </main>
  )
}
