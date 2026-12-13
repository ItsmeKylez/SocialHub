import { createLogger, getEnv } from '@socialhub/shared'

// One shared pino instance for server code. Redaction of tokens/passwords/cookies is built in.
let instance: ReturnType<typeof createLogger> | undefined
export function getLogger() {
  instance ??= createLogger({ name: 'web', level: getEnv().LOG_LEVEL })
  return instance
}
