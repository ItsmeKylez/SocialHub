// Liveness probe for Railway. Deliberately does not touch the database or read secrets, so a
// database outage restarts nothing and the response never leaks configuration.
export const dynamic = 'force-dynamic'

export function GET() {
  return Response.json({ status: 'ok' })
}
