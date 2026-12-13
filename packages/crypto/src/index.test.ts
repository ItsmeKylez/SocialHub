import { randomBytes } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { decrypt, encrypt, parseKey } from './index'

const key = randomBytes(32)

describe('crypto', () => {
  it('round-trips', () => {
    expect(decrypt(encrypt('EAAtoken', key, 'row1'), key, 'row1')).toBe('EAAtoken')
  })
  it('uses a fresh IV each time', () => {
    expect(encrypt('x', key)).not.toBe(encrypt('x', key))
  })
  it('rejects wrong key, wrong aad, and tampering', () => {
    const ct = encrypt('secret', key, 'a')
    expect(() => decrypt(ct, randomBytes(32), 'a')).toThrow()
    expect(() => decrypt(ct, key, 'b')).toThrow()
    const parts = ct.split('.')
    parts[3] = Buffer.from('tampered').toString('base64url')
    expect(() => decrypt(parts.join('.'), key, 'a')).toThrow()
  })
  it('rejects malformed input and bad keys', () => {
    expect(() => decrypt('nope', key)).toThrow()
    expect(() => parseKey('c2hvcnQ=')).toThrow()
    expect(parseKey(key.toString('base64')).length).toBe(32)
  })
})
