import type { Transaction } from 'kysely';
import type { DB } from '~db';
import type { Environment } from '~db/schemas/schema-primitives';
import { type ResolveDeployInput, type ResolveDeployResult, resolveDeploy } from './resolve-deploy';

const batchKey = (environment: Environment, release: string) => `${environment}\0${release}`;

/**
 * Dedupes resolveDeploy within one ingest batch. Events and summaries usually share
 * few (environment, release) pairs — avoids repeating deploy reads for every row.
 */
export const createBatchDeployResolver = () => {
	const byPair = new Map<string, Promise<ResolveDeployResult>>();

	const resolve = (
		trx: Transaction<DB>,
		input: ResolveDeployInput,
	): Promise<ResolveDeployResult> => {
		const key = batchKey(input.environment, input.release);
		const cached = byPair.get(key);
		if (cached) return cached;

		const pending = resolveDeploy(trx, input);
		byPair.set(key, pending);
		return pending;
	};

	return { resolve };
};
