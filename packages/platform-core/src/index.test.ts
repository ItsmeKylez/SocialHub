import { describe, expect, it } from 'vitest'
import {
  CONNECTION_STATUSES,
  PLATFORM_ERROR_KINDS,
  PlatformError,
  isConnectionStatus,
  isPlatformError,
  isPlatformId,
} from './index'

describe('platform ids and statuses', () => {
  it('accepts known values and rejects everything else', () => {
    expect(isPlatformId('facebook')).toBe(true)
    expect(isPlatformId('Facebook')).toBe(false)
    expect(isPlatformId('myspace')).toBe(false)
    expect(isPlatformId(undefined)).toBe(false)
    for (const s of CONNECTION_STATUSES) expect(isConnectionStatus(s)).toBe(true)
    expect(isConnectionStatus('deleted')).toBe(false)
  })
})

describe('PlatformError', () => {
  it('only rate_limited and transient are automatically retryable', () => {
    const retryable = PLATFORM_ERROR_KINDS.filter((k) => new PlatformError(k, 'x').retryable)
    expect(retryable.sort()).toEqual(['rate_limited', 'transient'])
  })

  it('never marks an unknown write outcome as retryable', () => {
    expect(new PlatformError('unknown_outcome', 'timeout after send').retryable).toBe(false)
  })

  it('flags only auth_expired as needing a reconnect', () => {
    for (const k of PLATFORM_ERROR_KINDS)
      expect(new PlatformError(k, 'x').requiresReconnect).toBe(k === 'auth_expired')
  })

  it('keeps metadata and cause, and is detected by isPlatformError', () => {
    const cause = new Error('boom')
    const e = new PlatformError('rate_limited', 'slow down', {
      retryAfterMs: 5000,
      platformCode: '4',
      cause,
    })
    expect(e.retryAfterMs).toBe(5000)
    expect(e.platformCode).toBe('4')
    expect(e.cause).toBe(cause)
    expect(e.name).toBe('PlatformError')
    expect(isPlatformError(e)).toBe(true)
    expect(isPlatformError(new Error('x'))).toBe(false)
  })
})
