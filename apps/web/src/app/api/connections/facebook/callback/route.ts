import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { can } from '@socialhub/auth'
import { isPlatformError } from '@socialhub/platform-core'
import { getApiContext } from '@/lib/api-context'
import { saveConnection } from '@/lib/connections'
import { getDb } from '@/lib/db'
import { appUrl, getFacebookSetup } from '@/lib/facebook'
import { getLogger } from '@/lib/logger'

export const dynamic = 'force-dynamic'
const STATE_COOKIE = 'sh_fb_state'

function sameState(a: string | undefined, b: string | null): boolean {
  if (!a || !b) return false
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

/** Facebook redirects back here. Every failure redirects to /connections with a fixed error code. */
export async function GET(request: Request) {
  const done = (query: string) => {
    const res = NextResponse.redirect(appUrl(`/connections?${query}`))
    res.cookies.delete({ name: STATE_COOKIE, path: '/api/connections/facebook' })
    return res
  }
  const ctx = await getApiContext(request.headers)
  if (!ctx) return NextResponse.redirect(appUrl('/sign-in'))
  if (!can(ctx.role, 'socialPage', 'connect')) return done('error=forbidden')
  const setup = getFacebookSetup()
  if (!setup) return done('error=not_configured')

  const url = new URL(request.url)
  const cookieState = request.headers
    .get('cookie')
    ?.split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${STATE_COOKIE}=`))
    ?.slice(STATE_COOKIE.length + 1)
  if (!sameState(cookieState, url.searchParams.get('state'))) return done('error=state')
  if (url.searchParams.get('error')) return done('error=denied') // user cancelled at Facebook
  const code = url.searchParams.get('code')
  if (!code) return done('error=invalid')

  try {
    const identity = await setup.adapter.exchangeCode({ code, redirectUri: setup.redirectUri })
    const targets = await setup.adapter.listTargets(identity)
    const { pageCount } = await saveConnection(
      { db: getDb(), key: setup.key },
      {
        organizationId: ctx.organizationId,
        userId: ctx.userId,
        platform: 'facebook',
        identity,
        targets,
      },
    )
    return done(`connected=${pageCount}`)
  } catch (err) {
    // Log the kind and Facebook's code only; never the message body, tokens or the code.
    getLogger().error(
      isPlatformError(err)
        ? { kind: err.kind, platformCode: err.platformCode }
        : { err: err instanceof Error ? err.name : 'unknown' },
      'facebook connect failed',
    )
    return done('error=facebook')
  }
}
