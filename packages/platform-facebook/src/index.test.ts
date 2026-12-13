import { describe, expect, it } from 'vitest'
import { isPlatformError } from '@socialhub/platform-core'
import { createHmac } from 'node:crypto'
import { FacebookAdapter, parseSignedRequest } from './index'

// FAKE-RESPONSE tests: they prove our request building, parsing and error mapping against what Meta's
// docs describe. They are NOT proof that Facebook accepts these calls (K-027: needs a live Page test).

type Call = { url: URL; init: RequestInit }
function fakeFetch(responses: Array<Response | Error>) {
  const calls: Call[] = []
  const f = ((url: URL, init: RequestInit) => {
    calls.push({ url, init })
    const next = responses.shift()
    if (!next) throw new Error('unexpected extra request')
    return next instanceof Error ? Promise.reject(next) : Promise.resolve(next)
  }) as unknown as typeof fetch
  return { f, calls }
}
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers })
const make = (f: typeof fetch) =>
  new FacebookAdapter({ appId: '111', appSecret: 'SECRET-xyz', graphVersion: 'v25.0', fetch: f })

describe('FacebookAdapter', () => {
  it('rejects bad config', () => {
    const f = fakeFetch([]).f
    expect(
      () => new FacebookAdapter({ appId: '', appSecret: 's', graphVersion: 'v25.0', fetch: f }),
    ).toThrow()
    expect(
      () => new FacebookAdapter({ appId: '1', appSecret: 's', graphVersion: '25', fetch: f }),
    ).toThrow()
  })

  it('builds the authorization URL with state, redirect and Page scopes', () => {
    const url = new URL(
      make(fakeFetch([]).f).buildAuthorizationUrl({
        state: 'abc',
        redirectUri: 'https://x.test/cb',
      }),
    )
    expect(url.origin + url.pathname).toBe('https://www.facebook.com/v25.0/dialog/oauth')
    expect(url.searchParams.get('client_id')).toBe('111')
    expect(url.searchParams.get('state')).toBe('abc')
    expect(url.searchParams.get('redirect_uri')).toBe('https://x.test/cb')
    expect(url.searchParams.get('scope')).toBe(
      'pages_show_list,pages_manage_posts,pages_read_engagement',
    )
    expect(url.searchParams.get('client_secret')).toBeNull()
  })

  it('exchanges a code for a long-lived token, identity and granted scopes', async () => {
    const { f, calls } = fakeFetch([
      json({ access_token: 'short' }),
      json({ access_token: 'long', expires_in: 5184000 }),
      json({ id: '42', name: 'Ann' }),
      json({
        data: [
          { permission: 'pages_show_list', status: 'granted' },
          { permission: 'pages_manage_posts', status: 'declined' },
        ],
      }),
    ])
    const id = await make(f).exchangeCode({ code: 'C', redirectUri: 'https://x.test/cb' })
    expect(id).toMatchObject({
      externalId: '42',
      displayName: 'Ann',
      accessToken: 'long',
      scopes: ['pages_show_list'],
    })
    expect(id.expiresAt!.getTime()).toBeGreaterThan(Date.now())
    expect(calls[1]!.url.searchParams.get('grant_type')).toBe('fb_exchange_token')
    expect(calls[1]!.url.searchParams.get('fb_exchange_token')).toBe('short')
  })

  it('lists Pages across pagination and skips Pages without a token', async () => {
    const { f, calls } = fakeFetch([
      json({
        data: [
          { id: 'p1', name: 'One', access_token: 't1' },
          { id: 'p2', name: 'NoToken' },
        ],
        paging: { cursors: { after: 'CUR' }, next: 'https://graph.facebook.com/next' },
      }),
      json({
        data: [{ id: 'p3', name: 'Three', access_token: 't3' }],
        paging: { cursors: { after: 'END' } },
      }),
    ])
    const targets = await make(f).listTargets({ accessToken: 'u' })
    expect(targets.map((t) => t.externalId)).toEqual(['p1', 'p3'])
    expect(calls[1]!.url.searchParams.get('after')).toBe('CUR')
  })

  it('reports token health from debug_token', async () => {
    const a = make(fakeFetch([json({ data: { is_valid: false } })]).f)
    expect(await a.checkTokenHealth('t')).toEqual({ ok: false, reason: 'expired' })
    const b = make(
      fakeFetch([json({ data: { is_valid: true, expires_at: 0, scopes: ['pages_show_list'] } })]).f,
    )
    expect(await b.checkTokenHealth('t')).toEqual({ ok: false, reason: 'missing_permission' })
    const c = make(
      fakeFetch([json({ data: { is_valid: true, expires_at: 0, scopes: ['pages_manage_posts'] } })])
        .f,
    )
    expect(await c.checkTokenHealth('t')).toEqual({ ok: true })
  })

  it('publishes text as a form POST to /{page}/feed', async () => {
    const { f, calls } = fakeFetch([json({ id: '1_2' })])
    const r = await make(f).publishText(
      { externalId: 'p1', name: 'P', accessToken: 'pt' },
      { text: 'hello', idempotencyKey: 'k' },
    )
    expect(r.externalPostId).toBe('1_2')
    expect(calls[0]!.url.pathname).toBe('/v25.0/p1/feed')
    expect(calls[0]!.init.method).toBe('POST')
    expect(String(calls[0]!.init.body)).toContain('message=hello')
    expect(calls[0]!.url.search).toBe('') // token is in the body, not the URL
  })

  it('maps Graph errors to the taxonomy', async () => {
    const run = async (status: number, error: object, write = false) => {
      const a = make(fakeFetch([json({ error }, status)]).f)
      const p = write
        ? a.publishText(
            { externalId: 'p', name: 'n', accessToken: 't' },
            { text: 'x', idempotencyKey: 'k' },
          )
        : a.listTargets({ accessToken: 't' })
      return p.catch((e: unknown) => e)
    }
    expect(await run(400, { code: 190, message: 'expired' })).toMatchObject({
      kind: 'auth_expired',
    })
    expect(await run(403, { code: 200, message: 'no perm' })).toMatchObject({
      kind: 'permission_denied',
    })
    expect(await run(400, { code: 4, message: 'limit' })).toMatchObject({
      kind: 'rate_limited',
      retryable: true,
    })
    expect(await run(400, { code: 100, message: 'bad' })).toMatchObject({ kind: 'invalid_request' })
    expect(await run(500, { code: 2, message: 'down' })).toMatchObject({ kind: 'transient' })
    expect(await run(500, { code: 2, message: 'down' }, true)).toMatchObject({
      kind: 'unknown_outcome',
      retryable: false,
    })
  })

  it('treats a network failure on a write as unknown_outcome, on a read as transient', async () => {
    const w = await make(fakeFetch([new Error('timeout')]).f)
      .publishText(
        { externalId: 'p', name: 'n', accessToken: 't' },
        { text: 'x', idempotencyKey: 'k' },
      )
      .catch((e: unknown) => e)
    expect(w).toMatchObject({ kind: 'unknown_outcome' })
    const r = await make(fakeFetch([new Error('dns')]).f)
      .listTargets({ accessToken: 't' })
      .catch((e: unknown) => e)
    expect(r).toMatchObject({ kind: 'transient' })
  })

  it('never leaks tokens or the app secret in error messages', async () => {
    const a = make(fakeFetch([json({ error: { code: 190, message: 'bad token' } }, 400)]).f)
    const err = await a
      .exchangeCode({ code: 'CODE', redirectUri: 'https://x.test/cb' })
      .catch((e: unknown) => e)
    expect(isPlatformError(err)).toBe(true)
    expect(String((err as Error).message)).not.toContain('SECRET-xyz')
    expect(String((err as Error).message)).not.toContain('CODE')
  })

  it('rejects empty post text before any request', async () => {
    const { f, calls } = fakeFetch([])
    await expect(
      make(f).publishText(
        { externalId: 'p', name: 'n', accessToken: 't' },
        { text: '  ', idempotencyKey: 'k' },
      ),
    ).rejects.toMatchObject({ kind: 'invalid_request' })
    expect(calls).toHaveLength(0)
  })
})

describe('parseSignedRequest', () => {
  const sign = (payload: object, secret: string) => {
    const p = Buffer.from(JSON.stringify(payload)).toString('base64url')
    return `${createHmac('sha256', secret).update(p).digest('base64url')}.${p}`
  }
  const body = { algorithm: 'HMAC-SHA256', user_id: '777' }
  it('accepts a correctly signed request', () => {
    expect(parseSignedRequest(sign(body, 'app-secret'), 'app-secret')).toEqual({ userId: '777' })
  })
  it('rejects wrong secret, tampered payload, other algorithm and garbage', () => {
    expect(parseSignedRequest(sign(body, 'app-secret'), 'other')).toBeNull()
    const [sig] = sign(body, 'app-secret').split('.')
    const forged = Buffer.from(JSON.stringify({ ...body, user_id: '1' })).toString('base64url')
    expect(parseSignedRequest(`${sig}.${forged}`, 'app-secret')).toBeNull()
    expect(parseSignedRequest(sign({ algorithm: 'none', user_id: '7' }, 's'), 's')).toBeNull()
    expect(parseSignedRequest(sign({ algorithm: 'HMAC-SHA256' }, 's'), 's')).toBeNull()
    for (const bad of ['', 'abc', 'a.b.c', '.', 'a.'])
      expect(parseSignedRequest(bad, 's')).toBeNull()
  })
})
