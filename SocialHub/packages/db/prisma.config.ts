import 'dotenv/config'
import { defineConfig } from 'prisma/config'

// DATABASE_URL is read from the environment (never committed). `prisma generate` does not need it.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env['DATABASE_URL'] ?? '' },
})
