import { createHmac, timingSafeEqual } from 'node:crypto'
import {
  PlatformError,
  type ConnectedIdentity,
  type PlatformAdapter,
  type PublishResult,
  type PublishTarget,
  type PublishTextInput,
  type TokenHealth,
} from '@socialhub/platform-core'

/**
 * Facebook Pages adapter over the official Graph API (no scraping, no browser automation).
 *
 * STATUS: written from Meta's documentation and tested ONLY with fake responses. It has never been
 * run against the real Graph API; do not call any feature "working" until it is live-tested on a real
 * Page (KNOWN_ISSUES K-025..K-027). The Graph version is configuration, never hard-coded.
 */

export const FACEBOOK_SCOPES = ['pages_show_list', 'pages_manage_posts', 'pages_read_engagement']

export interface FacebookConfig {
  appId: string
  appSecret: string
  /** e.g. "v25.0": read it from the app dashboard and pass it in (env META_GRAPH_API_VERSION). */
  graphVersion: string
  fetch?: typeof fetch
  timeoutMs?: number
}

type Query = Record<string, string>

interface GraphErrorBody {
  error?: {
    message?: string
    code?: number
    error_subcode?: number
    is_transient?: boolean
  }
}

const RATE_LIMIT_CODES = new Set([4, 17, 32, 613])
const PERMISSION_CODES = new Set([3, 10, 368])
const MAX_PAGES = 20

function truncate(text: string, max = 200): string {
  return text.length > max ? `${text.slice(0, max)}...` : text
}

export class FacebookAdapter implements PlatformAdapter {
  readonly id = 'facebook' as const
  private readonly cfg: Required<Omit<FacebookConfig, 'fetch'>>
  private readonly doFetch: typeof fetch

  constructor(config: FacebookConfig) {
    if (!config.appId || !config.appSecret)
      throw new Error('Facebook appId and appSecret are required')
    if (!/^v\d+\.\d+$/.test(config.graphVersion))
      throw new Error('graphVersion must look like "v25.0"')
    this.cfg = { timeoutMs: 15_000, ...config }
    this.doFetch = config.fetch ?? fetch
  }

  buildAuthorizationUrl(input: { state: string; redirectUri: string }): string {
    if (!input.state) throw new Error('state is required')
    const url = new URL(`https://www.facebook.com/${this.cfg.graphVersion}/dialog/oauth`)
    url.searchParams.set('client_id', this.cfg.appId)
    url.searchParams.set('redirect_uri', input.redirectUri)
    url.searchParams.set('state', input.state)
    url.searchParams.set('response_type', 'code')
    url.searchParams.set('scope', FACEBOOK_SCOPES.join(','))
    return url.toString()
  }

  async exchangeCode(input: { code: string; redirectUri: string }): Promise<ConnectedIdentity> {
    const short = await this.get<{ access_token: string }>('/oauth/access_token', {
      client_id: this.cfg.appId,
      client_secret: this.cfg.appSecret,
      redirect_uri: input.redirectUri,
      code: input.code,
    })
    // Long-lived user token; page tokens derived from it do not expire (per Meta docs, K-026).
    const long = await this.get<{ access_token: string; expires_in?: number }>(
      '/oauth/access_token',
      {
        grant_type: 'fb_exchange_token',
        client_id: this.cfg.appId,
        client_secret: this.cfg.appSecret,
        fb_exchange_token: short.access_token,
      },
    )
    const token = long.access_token
    const me = await this.get<{ id: string; name?: string }>('/me', {
      fields: 'id,name',
      access_token: token,
    })
    const perms = await this.get<{ data: { permission: string; status: string }[] }>(
      '/me/permissions',
      { access_token: token },
    )
    const scopes = perms.data.filter((p) => p.status === 'granted').map((p) => p.permission)
    const identity: ConnectedIdentity = { externalId: me.id, accessToken: token, scopes }
    if (me.name) identity.displayName = me.name
    if (long.expires_in && long.expires_in > 0)
      identity.expiresAt = new Date(Date.now() + long.expires_in * 1000)
    return identity
  }

  async listTargets(identity: { accessToken: string }): Promise<PublishTarget[]> {
    const targets: PublishTarget[] = []
    let after: string | undefined
    for (let i = 0; i < MAX_PAGES; i++) {
      const query: Query = {
        fields: 'id,name,access_token',
        limit: '100',
        access_token: identity.accessToken,
      }
      if (after) query['after'] = after
      const page = await this.get<{
        data: { id: string; name: string; access_token?: string }[]
        paging?: { cursors?: { after?: string }; next?: string }
      }>('/me/accounts', query)
      for (const p of page.data) {
        // A Page without a token means the user cannot publish to it: skip, never guess.
        if (p.access_token)
          targets.push({ externalId: p.id, name: p.name, accessToken: p.access_token })
      }
      after = page.paging?.next ? page.paging.cursors?.after : undefined
      if (!after) break
    }
    return targets
  }

  async checkTokenHealth(accessToken: string): Promise<TokenHealth> {
    const res = await this.get<{
      data: { is_valid: boolean; expires_at?: number; scopes?: string[] }
    }>('/debug_token', {
      input_token: accessToken,
      access_token: `${this.cfg.appId}|${this.cfg.appSecret}`,
    })
    const d = res.data
    if (!d.is_valid) return { ok: false, reason: 'expired' }
    if (d.scopes && !d.scopes.includes('pages_manage_posts'))
      return { ok: false, reason: 'missing_permission' }
    return d.expires_at ? { ok: true, expiresAt: new Date(d.expires_at * 1000) } : { ok: true }
  }

  async publishText(target: PublishTarget, input: PublishTextInput): Promise<PublishResult> {
    if (!input.text.trim()) throw new PlatformError('invalid_request', 'Post text is empty')
    const res = await this.post<{ id?: string }>(`/${encodeURIComponent(target.externalId)}/feed`, {
      message: input.text,
      access_token: target.accessToken,
    })
    if (!res.id)
      // 2xx without an id: the post may exist. Do not retry.
      throw new PlatformError(
        'unknown_outcome',
        'Facebook accepted the request but returned no post id',
      )
    return { externalPostId: res.id }
  }

  // ----------------------------------------------------------------------------------------
  private get<T>(path: string, query: Query): Promise<T> {
    const url = new URL(`https://graph.facebook.com/${this.cfg.graphVersion}${path}`)
    for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v)
    return this.request<T>(url, { method: 'GET' }, false)
  }

  private post<T>(path: string, body: Query): Promise<T> {
    const url = new URL(`https://graph.facebook.com/${this.cfg.graphVersion}${path}`)
    return this.request<T>(
      url,
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(body).toString(),
      },
      true,
    )
  }

  /** Error messages never contain the URL, query string or body (they carry tokens/secrets). */
  private async request<T>(url: URL, init: RequestInit, isWrite: boolean): Promise<T> {
    let res: Response
    try {
      res = await this.doFetch(url, { ...init, signal: AbortSignal.timeout(this.cfg.timeoutMs) })
    } catch (cause) {
      // Network failure or timeout. For a write we cannot know whether Facebook processed it.
      throw new PlatformError(
        isWrite ? 'unknown_outcome' : 'transient',
        isWrite
          ? 'No response from Facebook; the post may or may not exist'
          : 'Could not reach Facebook',
        { cause },
      )
    }
    let json: unknown
    try {
      json = await res.json()
    } catch {
      json = undefined
    }
    if (res.ok) {
      if (json === undefined)
        throw new PlatformError(
          isWrite ? 'unknown_outcome' : 'transient',
          'Unreadable response from Facebook',
        )
      return json as T
    }
    throw this.mapError(res.status, json as GraphErrorBody | undefined, isWrite, res.headers)
  }

  private mapError(
    status: number,
    body: GraphErrorBody | undefined,
    isWrite: boolean,
    headers: Headers,
  ): PlatformError {
    const e = body?.error
    const code = e?.code
    const platformCode = code === undefined ? String(status) : String(code)
    const message = truncate(`Facebook error ${platformCode}: ${e?.message ?? `HTTP ${status}`}`)
    const opts = { platformCode }
    if (code === 190) return new PlatformError('auth_expired', message, opts)
    if (code !== undefined && PERMISSION_CODES.has(code))
      return new PlatformError('permission_denied', message, opts)
    if (code !== undefined && code >= 200 && code <= 299)
      return new PlatformError('permission_denied', message, opts)
    if (
      status === 429 ||
      (code !== undefined && (RATE_LIMIT_CODES.has(code) || (code >= 80000 && code <= 80014)))
    ) {
      const retryAfter = Number(headers.get('retry-after'))
      return new PlatformError('rate_limited', message, {
        ...opts,
        ...(Number.isFinite(retryAfter) && retryAfter > 0
          ? { retryAfterMs: retryAfter * 1000 }
          : {}),
      })
    }
    if (status >= 500 || code === 1 || code === 2 || e?.is_transient)
      return new PlatformError(isWrite ? 'unknown_outcome' : 'transient', message, opts)
    return new PlatformError('invalid_request', message, opts)
  }
}

/**
 * Verifies and decodes a Meta `signed_request` (used by the data-deletion callback). Format:
 * `<base64url signature>.<base64url JSON payload>`, signature = HMAC-SHA256(payload part, app secret).
 * Returns null for anything malformed, wrongly signed or using another algorithm: callers must
 * treat null as "reject the request" and never act on unverified data.
 */
export function parseSignedRequest(
  signedRequest: string,
  appSecret: string,
): { userId: string } | null {
  const parts = signedRequest.split('.')
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null
  const [sigPart, payloadPart] = parts as [string, string]
  const expected = createHmac('sha256', appSecret).update(payloadPart).digest()
  const given = Buffer.from(sigPart, 'base64url')
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  try {
    const payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8')) as {
      algorithm?: unknown
      user_id?: unknown
    }
    if (payload.algorithm !== 'HMAC-SHA256') return null
    if (typeof payload.user_id !== 'string' || !payload.user_id) return null
    return { userId: payload.user_id }
  } catch {
    return null
  }
}
