/** @type {import('next').NextConfig} */
const nextConfig = {
  // Workspace packages ship TypeScript source.
  transpilePackages: ['@socialhub/auth', '@socialhub/db', '@socialhub/shared'],
  // better-auth and the Prisma client must not be bundled.
  serverExternalPackages: ['better-auth', '@prisma/client', 'pg'],
}
export default nextConfig
