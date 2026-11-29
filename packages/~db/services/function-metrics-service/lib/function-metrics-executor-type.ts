import type { Kysely, Transaction } from 'kysely';
import type { DB } from '../../..';

export type FunctionMetricsExecutor = Kysely<DB> | Transaction<DB>;
