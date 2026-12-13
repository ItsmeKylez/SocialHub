/** @type {import('next').NextConfig} */
const nextConfig = {
  // Workspace packages ship TypeScript source.
  transpilePackages: [
    '@socialhub/auth',
    '@socialhub/crypto',
    '@socialhub/db',
    '@socialhub/platform-core',
    '@socialhub/platform-facebook',
    '@socialhub/shared',
  ],
  // better-auth and the Prisma client must not be bundled.
  serverExternalPackages: ['better-auth', '@prisma/client', 'pg'],
}
export default nextConfig
