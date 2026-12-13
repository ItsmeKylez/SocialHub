import { describe, expect, it } from 'vitest'
import { can, ROLE_NAMES, statements, type Resource } from './rbac'

describe('RBAC policy', () => {
  it('owner may do everything', () => {
    for (const r of Object.keys(statements) as Resource[]) {
      for (const a of statements[r]) expect(can('owner', r, a as never)).toBe(true)
    }
  })

  it('admin may do everything except delete the organization', () => {
    for (const r of Object.keys(statements) as Resource[]) {
      for (const a of statements[r]) {
        const expected = !(r === 'organization' && a === 'delete')
        expect(can('admin', r, a as never), `${r}:${a}`).toBe(expected)
      }
    }
  })

  it('editor publishes but cannot manage people, pages or the organization', () => {
    expect(can('editor', 'post', 'publish')).toBe(true)
    expect(can('editor', 'media', 'upload')).toBe(true)
    expect(can('editor', 'socialPage', 'view')).toBe(true)
    expect(can('editor', 'socialPage', 'connect')).toBe(false)
    expect(can('editor', 'member', 'create')).toBe(false)
    expect(can('editor', 'invitation', 'create')).toBe(false)
    expect(can('editor', 'organization', 'update')).toBe(false)
  })

  it('viewer is read-only', () => {
    for (const r of ['socialPage', 'post', 'media'] as const)
      expect(can('viewer', r, 'view')).toBe(true)
    expect(can('viewer', 'post', 'create')).toBe(false)
    expect(can('viewer', 'post', 'publish')).toBe(false)
    expect(can('viewer', 'media', 'upload')).toBe(false)
    expect(can('viewer', 'member', 'create')).toBe(false)
  })

  it('fails closed on unknown, empty or missing roles', () => {
    expect(can(undefined, 'post', 'view')).toBe(false)
    expect(can(null, 'post', 'view')).toBe(false)
    expect(can('', 'post', 'view')).toBe(false)
    expect(can('superuser', 'post', 'view')).toBe(false)
    expect(can('Owner', 'post', 'view')).toBe(false)
  })

  it('combines comma-separated roles (any role grants)', () => {
    expect(can('viewer,editor', 'post', 'publish')).toBe(true)
    expect(can('viewer, admin', 'member', 'create')).toBe(true)
    expect(can('viewer,bogus', 'post', 'publish')).toBe(false)
  })

  it('exposes exactly the four agreed roles', () => {
    expect([...ROLE_NAMES]).toEqual(['owner', 'admin', 'editor', 'viewer'])
  })
})
