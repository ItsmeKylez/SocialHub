import { defineConfig, devices } from '@playwright/test'

const PORT = 3100
const baseURL = `http://localhost:${PORT}`

// Runs against the PRODUCTION build (`pnpm build` first). Needs DATABASE_URL pointing at a
// migrated PostgreSQL and BETTER_AUTH_SECRET; BETTER_AUTH_URL is forced to match baseURL.
// One worker: Better Auth's in-memory rate limiter is per server and sign-in allows only a few
// attempts per 10 s, so tests are sequential and keep sign-ins to a minimum.
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm start',
    url: `${baseURL}/api/health`,
    timeout: 120_000,
    reuseExistingServer: false,
    env: {
      ...(process.env as Record<string, string>),
      PORT: String(PORT),
      NODE_ENV: 'production',
      BETTER_AUTH_URL: baseURL,
    },
  },
})
