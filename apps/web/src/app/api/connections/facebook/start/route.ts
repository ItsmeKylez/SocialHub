import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { can } from '@socialhub/auth'
import { getApiContext } from '@/lib/api-context'
import { appUrl, getFacebookSetup } from '@/lib/facebook'

export const dynamic = 'force-dynamic'
const STATE_COOKIE = 'sh_fb_state'

/** Starts the Facebook OAuth flow: needs a signed-in member who may connect pages. */
export async function GET(request: Request) {
  const ctx = await getApiContext(request.headers)
  if (!ctx) return NextResponse.redirect(appUrl('/sign-in'))
  if (!can(ctx.role, 'socialPage', 'connect'))
    return NextResponse.redirect(appUrl('/connections?error=forbidden'))
  const setup = getFacebookSetup()
  if (!setup) return NextResponse.redirect(appUrl('/connections?error=not_configured'))

  const state = randomBytes(32).toString('base64url')
  const res = NextResponse.redirect(
    setup.adapter.buildAuthorizationUrl({ state, redirectUri: setup.redirectUri }),
  )
  res.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env['NODE_ENV'] === 'production',
    sameSite: 'lax', // must be sent on the top-level redirect back from Facebook
    path: '/api/connections/facebook',
    maxAge: 600,
  })
  return res
}
