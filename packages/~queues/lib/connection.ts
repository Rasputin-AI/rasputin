import type { ConnectionOptions } from 'bullmq';
import { queueRedis, queueWorkerRedis } from '~integrations/server';

/** BullMQ ships its own ioredis types; the runtime client is compatible. */
export const queueConnection = queueRedis as ConnectionOptions;
export const queueWorkerConnection = queueWorkerRedis as ConnectionOptions;
