import { expect, test, type Page } from '@playwright/test'

const PASSWORD = 'correct-horse-battery'
const unique = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

async function signUp(page: Page, email: string, name: string) {
  await page.goto('/sign-up')
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
}

async function createWorkspace(page: Page, name: string) {
  await page.getByLabel('Workspace name').fill(name)
  await page.getByRole('button', { name: 'Create workspace' }).click()
}

test('health endpoint reports ok without leaking config', async ({ request }) => {
  const res = await request.get('/api/health')
  expect(res.status()).toBe(200)
  expect(await res.json()).toEqual({ status: 'ok' })
})

test('signed-out visitors are sent to sign-in', async ({ page }) => {
  for (const path of ['/dashboard', '/members']) {
    await page.goto(path)
    await expect(page).toHaveURL(/\/sign-in/)
  }
})

test('sign-up rejects a too-short password', async ({ page }) => {
  await page.goto('/sign-up')
  await page.getByLabel('Name').fill('Short')
  await page.getByLabel('Email').fill(`short-${unique()}@example.test`)
  await page.getByLabel('Password').fill('short')
  await page.getByRole('button', { name: 'Create account' }).click()
  // Either the browser blocks submit (minLength) or the server returns an alert; both stay on /sign-up.
  await expect(page).toHaveURL(/\/sign-up/)
})

test('account, workspaces, roles and sign-out journey', async ({ page }) => {
  const id = unique()
  const email = `e2e-${id}@example.test`

  await signUp(page, email, 'E2E User')
  await expect(page).toHaveURL(/\/onboarding/)

  await createWorkspace(page, `Alpha ${id}`)
  await expect(page).toHaveURL(/\/dashboard/)
  await expect(page.getByRole('heading', { name: `Alpha ${id}` })).toBeVisible()
  await expect(page.getByText('owner', { exact: true })).toBeVisible()

  // Members page lists the creator.
  await page.getByRole('link', { name: 'Members' }).first().click()
  await expect(page).toHaveURL(/\/members/)
  await expect(page.getByRole('cell', { name: email })).toBeVisible()

  // Connections page works for an owner; with no Meta settings nothing can be connected.
  await page.getByRole('link', { name: 'Connections' }).first().click()
  await expect(page).toHaveURL(/\/connections/)
  await expect(page.getByRole('heading', { name: 'Connections' })).toBeVisible()
  await expect(page.getByText('Nothing connected yet.')).toBeVisible()
  await page.getByRole('link', { name: 'Members' }).first().click()

  // Second workspace + switching persists across reload.
  await page.getByRole('link', { name: 'New workspace' }).click()
  await createWorkspace(page, `Beta ${id}`)
  await expect(page.getByRole('heading', { name: `Beta ${id}` })).toBeVisible()
  await page.getByLabel('Workspace').selectOption({ label: `Alpha ${id}` })
  await expect(page.getByRole('heading', { name: `Alpha ${id}` })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: `Alpha ${id}` })).toBeVisible()

  // Sign out blocks the app.
  await page.getByRole('button', { name: 'Sign out' }).first().click()
  await expect(page).toHaveURL(/\/sign-in/)
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/sign-in/)

  // Wrong password fails, correct password works.
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('definitely-wrong-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page).toHaveURL(/\/sign-in/)

  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/dashboard/)
})

test('Facebook data-deletion callback rejects unsigned requests; status page is public', async ({
  request,
  page,
}) => {
  const res = await request.post('/api/facebook/data-deletion', {
    form: { signed_request: 'bogus.bogus' },
  })
  expect([400, 503]).toContain(res.status()) // 503 when Meta is not configured, 400 when it is
  await page.goto('/data-deletion?code=abc')
  await expect(page.getByRole('heading', { name: 'Data deletion' })).toBeVisible()
  // Starting the connect flow signed out goes to sign-in, never to Facebook.
  await page.goto('/api/connections/facebook/start')
  await expect(page).toHaveURL(/\/sign-in/)
})

test('mobile layout has no horizontal page scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const overflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

  await page.goto('/sign-in')
  expect(await overflow()).toBeLessThanOrEqual(0)

  const id = unique()
  await signUp(page, `m-${id}@example.test`, 'Mobile')
  await createWorkspace(page, `Mobile ${id}`)
  await expect(page).toHaveURL(/\/dashboard/)
  expect(await overflow()).toBeLessThanOrEqual(0)
})
