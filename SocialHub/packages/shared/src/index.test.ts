import { describe, expect, it } from 'vitest'
import { PRODUCT_NAME } from './index'

describe('toolchain smoke test', () => {
  it('resolves workspace sources and runs vitest', () => {
    expect(PRODUCT_NAME).toBe('SocialHub')
  })
})
