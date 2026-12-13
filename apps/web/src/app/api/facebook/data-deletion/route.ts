import { randomBytes } from 'node:crypto'
import { parseSignedRequest } from '@socialhub/platform-facebook'
import { deletePlatformUserData } from '@/lib/connections'
import { getDb } from '@/lib/db'
import { appUrl, getFacebookSetup } from '@/lib/facebook'
import { getLogger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

/**
 * Meta "data deletion request" callback. Authenticated only by the HMAC signature of signed_request
 * (app secret); unsigned or wrongly signed requests are rejected and change nothing.
 */
export async function POST(request: Request) {
  const setup = getFacebookSetup()
  if (!setup) return Response.json({ error: 'not_configured' }, { status: 503 })
  const form = await request.formData().catch(() => null)
  const signed = form?.get('signed_request')
  const parsed = typeof signed === 'string' ? parseSignedRequest(signed, setup.appSecret) : null
  if (!parsed) return Response.json({ error: 'invalid_request' }, { status: 400 })

  const removed = await deletePlatformUserData(getDb(), 'facebook', parsed.userId)
  const code = randomBytes(12).toString('base64url')
  getLogger().info({ removed }, 'facebook data deletion processed')
  return Response.json({
    url: appUrl(`/data-deletion?code=${code}`).toString(),
    confirmation_code: code,
  })
}
