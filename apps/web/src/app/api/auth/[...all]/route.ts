import { toNextJsHandler } from 'better-auth/next-js'
import { getAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// Delegates to Better Auth for every /api/auth/* route (sign-up, sign-in, organization, ...).
export const GET = (req: Request) => toNextJsHandler(getAuth()).GET(req)
export const POST = (req: Request) => toNextJsHandler(getAuth()).POST(req)
