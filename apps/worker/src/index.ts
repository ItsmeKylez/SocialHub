import { createServer } from 'node:http'
import { Redis } from 'ioredis'
import { createLogger, parseWorkerEnv } from '@socialhub/shared'
import { createSystemWorker } from './queues'

const env = parseWorkerEnv(process.env)
const log = createLogger({ name: 'worker', level: env.LOG_LEVEL })

// BullMQ workers require maxRetriesPerRequest: null on their Redis connection.
const connection = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null })
connection.on('error', (err) => log.error({ err: err.message }, 'redis connection error'))

const worker = createSystemWorker(connection)
worker.on('failed', (job, err) => log.error({ jobId: job?.id, err: err.message }, 'job failed'))
worker.on('completed', (job) => log.debug({ jobId: job.id }, 'job completed'))

// Health endpoint for Railway: 200 only while Redis answers PING.
const server = createServer((req, res) => {
  if (req.url !== '/health') {
    res.writeHead(404).end()
    return
  }
  connection
    .ping()
    .then(() => res.writeHead(200, { 'content-type': 'application/json' }).end('{"status":"ok"}'))
    .catch(() => res.writeHead(503).end('{"status":"redis-unavailable"}'))
})
server.listen(env.PORT, '0.0.0.0', () => log.info({ port: env.PORT }, 'worker started'))

let stopping = false
async function shutdown(signal: string) {
  if (stopping) return
  stopping = true
  log.info({ signal }, 'shutting down')
  server.close()
  await worker.close() // waits for in-flight jobs
  connection.disconnect()
  process.exit(0)
}
process.on('SIGTERM', () => void shutdown('SIGTERM'))
process.on('SIGINT', () => void shutdown('SIGINT'))
