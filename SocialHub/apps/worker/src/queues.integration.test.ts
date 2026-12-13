import { Redis } from 'ioredis'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { QueueEvents } from 'bullmq'
import { createSystemQueue, createSystemWorker, QUEUE_NAMES } from './queues'

const url = process.env.REDIS_URL

// Real Redis only; skipped without REDIS_URL (same convention as the DB tests).
describe.skipIf(!url)('system queue (real Redis)', () => {
  let connection: Redis
  let worker: ReturnType<typeof createSystemWorker>
  let queue: ReturnType<typeof createSystemQueue>
  let events: QueueEvents

  beforeAll(async () => {
    connection = new Redis(url!, { maxRetriesPerRequest: null })
    queue = createSystemQueue(connection)
    await queue.obliterate({ force: true })
    worker = createSystemWorker(connection)
    events = new QueueEvents(QUEUE_NAMES.system, { connection: connection.duplicate() })
    await events.waitUntilReady()
  })

  afterAll(async () => {
    await worker.close()
    await events.close()
    await queue.obliterate({ force: true })
    await queue.close()
    connection.disconnect()
  })

  it('processes a ping job end to end', async () => {
    const job = await queue.add('ping', {})
    const result = await job.waitUntilFinished(events, 10_000)
    expect(result.pong).toBe(true)
  })

  it('fails unknown jobs instead of silently dropping them', async () => {
    const job = await queue.add('nope', {}, { attempts: 1 })
    await expect(job.waitUntilFinished(events, 10_000)).rejects.toThrow(/Unknown system job/)
  })
})
