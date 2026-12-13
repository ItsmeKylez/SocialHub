import { parseKey } from '@socialhub/crypto'
import { FacebookAdapter } from '@socialhub/platform-facebook'
import { getEnv } from '@socialhub/shared'

export interface FacebookSetup {
  adapter: FacebookAdapter
  key: Buffer
  appSecret: string
  redirectUri: string
}

/**
 * Facebook is available only when the Meta app id, secret, Graph version AND the token encryption
 * key are all configured. Returns null otherwise, so the UI says "not configured" instead of failing.
 */
export function getFacebookSetup(): FacebookSetup | null {
  const env = getEnv()
  const { META_APP_ID, META_APP_SECRET, META_GRAPH_API_VERSION, TOKEN_ENCRYPTION_KEY } = env
  if (!META_APP_ID || !META_APP_SECRET || !META_GRAPH_API_VERSION || !TOKEN_ENCRYPTION_KEY)
    return null
  return {
    adapter: new FacebookAdapter({
      appId: META_APP_ID,
      appSecret: META_APP_SECRET,
      graphVersion: META_GRAPH_API_VERSION,
    }),
    key: parseKey(TOKEN_ENCRYPTION_KEY),
    appSecret: META_APP_SECRET,
    redirectUri: `${env.BETTER_AUTH_URL.replace(/\/$/, '')}/api/connections/facebook/callback`,
  }
}

/** Absolute URL on this app's public origin (never derived from request headers). */
export function appUrl(path: string): URL {
  return new URL(path, getEnv().BETTER_AUTH_URL)
}
