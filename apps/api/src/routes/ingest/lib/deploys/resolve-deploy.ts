import { sql, type Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import type { DB } from '~db';
import type { Environment } from '~db/schemas/schema-primitives';
import { clampDeployOccurredAt } from './clamp-deploy-occurred-at';
import { deployTipCacheKey, getFreshCachedDeployId } from './deploy-tip-cache';
import { readDeployState } from './read-deploy-state';
import { reuseDeployId } from './reuse-deploy-id';

export type ResolveDeployInput = {
	organizationId: string;
	projectId: string;
	release: string;
	environment: Environment;
	at: Date;
	contextId: string;
};

export type ResolveDeployResult = {
	deployId: string;
	/** True only when deployId is the current tip for this project/env — safe to tip-cache. */
	isTip: boolean;
	created: boolean;
	needsAlert: boolean;
};

/**
 * Maps a (release, environment, occurred_at) pair to a deploys row id.
 * Creates the deploy row at ingest when none exists — POST /deploy is an optimization
 * for clean releases, not required for attribution.
 * Does not write the tip cache — caller must rememberDeployTip after commit,
 * and only when isTip is true (laggard coalesce must not poison the tip cache).
 *
 * Recheck-after-lock assumes READ COMMITTED (Postgres default): each statement
 * sees a fresh snapshot, so after waiting on the advisory lock we observe rows
 * committed by the previous holder. REPEATABLE READ would make the recheck miss
 * those inserts and create duplicates — do not raise isolation on ingest txns.
 */
export const resolveDeploy = async (
	trx: Transaction<DB>,
	input: ResolveDeployInput,
): Promise<ResolveDeployResult> => {
	const { organizationId, projectId, environment, at, contextId, release } = input;

	// Clamp once for reads + write — raw forward skew would make a young tip look
	// old and recreate the rolling-deploy thrash the coalesce window prevents.
	const effectiveAt = clampDeployOccurredAt(at, new Date());

	const cachedId = getFreshCachedDeployId(projectId, environment, release);
	if (cachedId) {
		// Cache only stores tips, so a hit means this release is tip.
		return { deployId: cachedId, isTip: true, created: false, needsAlert: false };
	}

	const state = await readDeployState(trx, projectId, environment, release, effectiveAt);
	const reused = reuseDeployId(state.forRelease, state.tip, effectiveAt);
	if (reused && state.forRelease && state.tip) {
		return {
			deployId: reused,
			isTip: state.forRelease.id === state.tip.id,
			created: false,
			needsAlert: environment === 'production' && state.forRelease.notified_at == null,
		};
	}

	const lockKey = deployTipCacheKey(projectId, environment);
	// Lock held until end of enclosing txn — only taken on the rare create path.
	await sql`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`.execute(trx);

	const recheck = await readDeployState(trx, projectId, environment, release, effectiveAt);
	const reusedAfterLock = reuseDeployId(recheck.forRelease, recheck.tip, effectiveAt);
	if (reusedAfterLock && recheck.forRelease && recheck.tip) {
		return {
			deployId: reusedAfterLock,
			isTip: recheck.forRelease.id === recheck.tip.id,
			created: false,
			needsAlert: environment === 'production' && recheck.forRelease.notified_at == null,
		};
	}

	const created = await trx
		.insertInto(TABLES.Deploy)
		.values({
			organization_id: organizationId,
			project_id: projectId,
			release,
			environment,
			first_seen_at: effectiveAt,
			notified_at: environment === 'production' ? null : effectiveAt,
		})
		.returning(['id'])
		.executeTakeFirstOrThrow();

	logger.debug('Created deploy row', contextId, { deployId: created.id, release, environment });
	return {
		deployId: created.id,
		isTip: true,
		created: true,
		needsAlert: environment === 'production',
	};
};
