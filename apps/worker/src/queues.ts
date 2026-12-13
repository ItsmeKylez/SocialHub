import { Queue, Worker, type ConnectionOptions, type Job } from 'bullmq'

/** Queue names are the contract between web (producer) and worker (consumer). */
export const QUEUE_NAMES = { system: 'system' } as const

export interface PingResult {
  pong: true
  at: string
}

/**
 * Skeleton processor only: proves Redis + BullMQ + the worker process work on Railway.
 * Real processors (publishing, media) arrive in M3+ and must follow ARCHITECTURE.md
 * (atomic claim, store external ids, never re-send an unknown outcome).
 */
export async function processSystemJob(job: Job): Promise<PingResult> {
  if (job.name !== 'ping') throw new Error(`Unknown system job: ${job.name}`)
  return { pong: true, at: new Date().toISOString() }
}

export function createSystemQueue(connection: ConnectionOptions) {
  return new Queue(QUEUE_NAMES.system, { connection })
}

export function createSystemWorker(connection: ConnectionOptions) {
  return new Worker(QUEUE_NAMES.system, processSystemJob, { connection, concurrency: 2 })
}
