import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

/**
 * AES-256-GCM encryption for secrets at rest (future OAuth/Page access tokens).
 * Uses only node:crypto. Output format: `v1.<iv>.<tag>.<ciphertext>` (base64url parts).
 * `aad` (additional authenticated data, e.g. the owning row id) binds a ciphertext to its context,
 * so a token copied to another row fails to decrypt.
 */
const VERSION = 'v1'
const IV_BYTES = 12
const TAG_BYTES = 16

/** Parses a base64 / base64url encoded 32-byte key (`openssl rand -base64 32`). */
export function parseKey(encoded: string): Buffer {
  const key = Buffer.from(encoded, 'base64')
  if (key.length !== 32) throw new Error('Encryption key must decode to exactly 32 bytes')
  return key
}

export function encrypt(plaintext: string, key: Buffer, aad?: string): string {
  if (key.length !== 32) throw new Error('Encryption key must be 32 bytes')
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv('aes-256-gcm', key, iv, { authTagLength: TAG_BYTES })
  if (aad !== undefined) cipher.setAAD(Buffer.from(aad, 'utf8'))
  const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [
    VERSION,
    iv.toString('base64url'),
    tag.toString('base64url'),
    ct.toString('base64url'),
  ].join('.')
}

/** Throws on wrong key, wrong aad, tampering or malformed input. Never returns partial data. */
export function decrypt(payload: string, key: Buffer, aad?: string): string {
  if (key.length !== 32) throw new Error('Encryption key must be 32 bytes')
  const parts = payload.split('.')
  if (parts.length !== 4 || parts[0] !== VERSION)
    throw new Error('Unsupported or malformed ciphertext')
  const iv = Buffer.from(parts[1]!, 'base64url')
  const tag = Buffer.from(parts[2]!, 'base64url')
  const ct = Buffer.from(parts[3]!, 'base64url')
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) throw new Error('Malformed ciphertext')
  const decipher = createDecipheriv('aes-256-gcm', key, iv, { authTagLength: TAG_BYTES })
  if (aad !== undefined) decipher.setAAD(Buffer.from(aad, 'utf8'))
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8')
}
