import { describe, expect, it } from 'vitest'
import { parseEnv } from './env'

const ok = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  BETTER_AUTH_SECRET: 'x'.repeat(32),
  BETTER_AUTH_URL: 'http://localhost:3000',
}

describe('parseEnv', () => {
  it('accepts a valid env and applies defaults', () => {
    const env = parseEnv(ok)
    expect(env.LOG_LEVEL).toBe('info')
    expect(env.NODE_ENV).toBe('development')
  })
  it('rejects missing / short / malformed values without echoing secrets', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/)
    expect(() => parseEnv({ ...ok, BETTER_AUTH_SECRET: 'short' })).toThrow(/BETTER_AUTH_SECRET/)
    expect(() => parseEnv({ ...ok, BETTER_AUTH_URL: 'nope' })).toThrow(/BETTER_AUTH_URL/)
    try {
      parseEnv({ ...ok, BETTER_AUTH_SECRET: 'supersecretshort' })
    } catch (e) {
      expect(String(e)).not.toContain('supersecretshort')
    }
  })
  it('validates TOKEN_ENCRYPTION_KEY length', () => {
    expect(() => parseEnv({ ...ok, TOKEN_ENCRYPTION_KEY: 'c2hvcnQ=' })).toThrow(
      /TOKEN_ENCRYPTION_KEY/,
    )
    expect(
      parseEnv({ ...ok, TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString('base64') }),
    ).toBeTruthy()
  })
})

describe('parseWorkerEnv', () => {
  it('requires a redis URL and defaults the port', async () => {
    const { parseWorkerEnv } = await import('./env')
    expect(() => parseWorkerEnv({})).toThrow(/REDIS_URL/)
    expect(() => parseWorkerEnv({ REDIS_URL: 'http://x' })).toThrow(/REDIS_URL/)
    const env = parseWorkerEnv({ REDIS_URL: 'redis://localhost:6379' })
    expect(env.PORT).toBe(8080)
  })
  it('validates optional Meta settings', () => {
    expect(parseEnv(ok).META_APP_ID).toBeUndefined()
    const meta = {
      META_APP_ID: '123456',
      META_APP_SECRET: 's'.repeat(32),
      META_GRAPH_API_VERSION: 'v25.0',
    }
    expect(parseEnv({ ...ok, ...meta }).META_GRAPH_API_VERSION).toBe('v25.0')
    expect(() => parseEnv({ ...ok, ...meta, META_APP_ID: 'abc' })).toThrow(/META_APP_ID/)
    expect(() => parseEnv({ ...ok, ...meta, META_GRAPH_API_VERSION: '25' })).toThrow(
      /META_GRAPH_API_VERSION/,
    )
  })
})
