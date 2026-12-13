/**
 * Platform adapter contract (M2). Types, constants and the error taxonomy only: no network calls,
 * no platform logic. Each platform package (e.g. platform-facebook) implements PlatformAdapter.
 * Rules from ARCHITECTURE.md: official APIs only, tokens never leave the server, and an unknown
 * publish outcome is never blindly retried (it could create a duplicate post).
 */

export const PLATFORM_IDS = ['facebook'] as const
export type PlatformId = (typeof PLATFORM_IDS)[number]

export function isPlatformId(value: unknown): value is PlatformId {
  return typeof value === 'string' && (PLATFORM_IDS as readonly string[]).includes(value)
}

/** Stored in SocialAccount.status / SocialPage.status (validated here, not by a DB CHECK). */
export const CONNECTION_STATUSES = ['active', 'needs_reauth', 'revoked'] as const
export type ConnectionStatus = (typeof CONNECTION_STATUSES)[number]

export function isConnectionStatus(value: unknown): value is ConnectionStatus {
  return typeof value === 'string' && (CONNECTION_STATUSES as readonly string[]).includes(value)
}

// ---------------------------------------------------------------------------------------------
// Error taxonomy
// ---------------------------------------------------------------------------------------------

export const PLATFORM_ERROR_KINDS = [
  /** Token expired, revoked or invalid: user must reconnect. Never retry. */
  'auth_expired',
  /** Token is valid but lacks a permission or the user lost Page access. Never retry. */
  'permission_denied',
  /** Platform asked us to slow down. Retry later (after `retryAfterMs` if given). */
  'rate_limited',
  /** The request itself is wrong (bad parameters, unsupported media). Never retry unchanged. */
  'invalid_request',
  /** Request definitely did not take effect (network failure before send, 5xx on a read). Safe to retry. */
  'transient',
  /** A write may or may not have happened (timeout after send). NEVER auto-retry; reconcile first. */
  'unknown_outcome',
  /** The platform or feature is not supported by this adapter. */
  'unsupported',
] as const
export type PlatformErrorKind = (typeof PLATFORM_ERROR_KINDS)[number]

const RETRYABLE: ReadonlySet<PlatformErrorKind> = new Set(['rate_limited', 'transient'])

export class PlatformError extends Error {
  readonly kind: PlatformErrorKind
  readonly retryAfterMs: number | undefined
  /** Platform's own error code, for logs only. Never put tokens or user content in `message`. */
  readonly platformCode: string | undefined

  constructor(
    kind: PlatformErrorKind,
    message: string,
    opts: { retryAfterMs?: number; platformCode?: string; cause?: unknown } = {},
  ) {
    super(message, opts.cause === undefined ? undefined : { cause: opts.cause })
    this.name = 'PlatformError'
    this.kind = kind
    this.retryAfterMs = opts.retryAfterMs
    this.platformCode = opts.platformCode
  }

  /** True only for kinds that are safe to repeat automatically. */
  get retryable(): boolean {
    return RETRYABLE.has(this.kind)
  }

  /** Account/page must be marked needs_reauth when this is true. */
  get requiresReconnect(): boolean {
    return this.kind === 'auth_expired'
  }
}

export function isPlatformError(value: unknown): value is PlatformError {
  return value instanceof PlatformError
}

// ---------------------------------------------------------------------------------------------
// Adapter contract
// ---------------------------------------------------------------------------------------------

/** Result of exchanging an OAuth code. Tokens are plaintext here only; encrypt before storing. */
export interface ConnectedIdentity {
  externalId: string
  displayName?: string
  accessToken: string
  expiresAt?: Date
  scopes: string[]
}

/** Something posts can be published to (a Facebook Page). Token is plaintext in memory only. */
export interface PublishTarget {
  externalId: string
  name: string
  accessToken: string
}

export type TokenHealth =
  | { ok: true; expiresAt?: Date }
  | { ok: false; reason: 'expired' | 'revoked' | 'missing_permission' }

export interface PublishTextInput {
  text: string
  /**
   * Stable key per intended post, for the CALLER's bookkeeping (claim the job, store the result).
   * A platform that cannot de-duplicate server-side (Facebook feed posts cannot) must throw
   * `unknown_outcome` whenever it cannot tell whether the post was created, never retry itself.
   */
  idempotencyKey: string
}

export interface PublishResult {
  externalPostId: string
  /** Public URL when the platform returns one. */
  url?: string
}

export interface PlatformAdapter {
  readonly id: PlatformId
  /** Where to send the user to authorize. `state` must be verified by the caller on return. */
  buildAuthorizationUrl(input: { state: string; redirectUri: string }): string
  exchangeCode(input: { code: string; redirectUri: string }): Promise<ConnectedIdentity>
  /** Pages/targets the connected identity can publish to. */
  listTargets(identity: Pick<ConnectedIdentity, 'accessToken'>): Promise<PublishTarget[]>
  checkTokenHealth(accessToken: string): Promise<TokenHealth>
  publishText(target: PublishTarget, input: PublishTextInput): Promise<PublishResult>
}
