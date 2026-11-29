import { sql, type Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';
import type { Environment } from '~db/schemas/schema-primitives';
import {
	applyDailyCountDeltas,
	applyEnvironmentStatsDeltas,
	applyReleaseCountDeltas,
} from './bump-and-prune-error-group-counts';
import {
	errorGroupRegressionSet,
	loadErrorGroupRegressionPrior,
	occurrenceWouldRegress,
	recordReopenedIfFlipped,
	shouldRegress,
	shouldRegressAny,
} from './error-group-regression';
import { errorGroupingDayKey } from './error-grouping-day-key';

type BumpByIdInput = {
	organizationId: string;
	projectId: string;
	errorGroupId: string;
	release: string;
	environment: Environment;
	deployId: string;
	occurredAt: Date;
	delta?: number;
};

type EnvironmentDelta = {
	extra: number;
	minOccurredAt: Date;
	maxOccurredAt: Date;
	dailyDeltas: Map<string, number>;
};

type GroupBuffer = {
	id: string;
	projectId: string;
	organizationId: string;
	occurrenceCount: number;
	pendingExtra: number;
	dailyDeltas: Map<string, number>;
	releaseDeltas: Map<string, number>;
	environmentDeltas: Map<Environment, EnvironmentDelta>;
	minOccurredAt: Date;
	maxOccurredAt: Date;
	deployId: string;
	lastDeployId: string;
	seenDeployIds: Set<string>;
	isResolved: boolean;
	regressEvidence: { deployId: string; occurredAt: Date } | null;
};

type BumpResult = {
	id: string;
	occurrenceCount: number;
	reopened: boolean;
	created: boolean;
};

const applyDelta = (
	buf: GroupBuffer,
	input: BumpByIdInput,
	delta: number,
	day: string,
): GroupBuffer => {
	buf.occurrenceCount += delta;
	buf.pendingExtra += delta;
	buf.dailyDeltas.set(day, (buf.dailyDeltas.get(day) ?? 0) + delta);
	buf.releaseDeltas.set(input.release, (buf.releaseDeltas.get(input.release) ?? 0) + delta);
	const environmentDelta = buf.environmentDeltas.get(input.environment);
	if (environmentDelta) {
		environmentDelta.extra += delta;
		environmentDelta.dailyDeltas.set(day, (environmentDelta.dailyDeltas.get(day) ?? 0) + delta);
		if (input.occurredAt < environmentDelta.minOccurredAt) {
			environmentDelta.minOccurredAt = input.occurredAt;
		}
		if (input.occurredAt >= environmentDelta.maxOccurredAt) {
			environmentDelta.maxOccurredAt = input.occurredAt;
		}
	} else {
		buf.environmentDeltas.set(input.environment, {
			extra: delta,
			minOccurredAt: input.occurredAt,
			maxOccurredAt: input.occurredAt,
			dailyDeltas: new Map([[day, delta]]),
		});
	}
	buf.seenDeployIds.add(input.deployId);
	if (input.occurredAt < buf.minOccurredAt) buf.minOccurredAt = input.occurredAt;
	if (input.occurredAt >= buf.maxOccurredAt) {
		buf.maxOccurredAt = input.occurredAt;
		buf.lastDeployId = input.deployId;
	}
	return buf;
};

export const createBatchErrorGroupIdBuffer = () => {
	const byId = new Map<string, GroupBuffer>();

	const bump = async (trx: Transaction<DB>, input: BumpByIdInput): Promise<BumpResult | null> => {
		const delta = Math.max(1, Math.floor(input.delta ?? 1));
		const day = errorGroupingDayKey(input.occurredAt);
		const existing = byId.get(input.errorGroupId);

		if (existing) {
			applyDelta(existing, input, delta, day);
			const reopened =
				existing.isResolved &&
				(await occurrenceWouldRegress(
					trx,
					existing.id,
					existing.projectId,
					input.deployId,
					input.occurredAt,
				));
			if (reopened && !existing.regressEvidence) {
				existing.regressEvidence = { deployId: input.deployId, occurredAt: input.occurredAt };
			}
			return {
				id: existing.id,
				occurrenceCount: existing.occurrenceCount,
				reopened,
				created: false,
			};
		}

		const row = await trx
			.selectFrom(TABLES.ErrorGroup)
			.select([
				'id',
				'occurrence_count',
				'organization_id',
				'resolution_state',
				shouldRegress(input.deployId, input.occurredAt).as('regress'),
			])
			.where('id', '=', input.errorGroupId)
			.where('project_id', '=', input.projectId)
			.executeTakeFirst();

		if (!row) return null;

		const priorCount = Number(row.occurrence_count);
		const isResolved = row.resolution_state === 'resolved';
		const reopened = row.regress === true;
		const buf: GroupBuffer = {
			id: row.id,
			projectId: input.projectId,
			organizationId: row.organization_id,
			occurrenceCount: priorCount,
			pendingExtra: 0,
			dailyDeltas: new Map(),
			releaseDeltas: new Map(),
			environmentDeltas: new Map(),
			minOccurredAt: input.occurredAt,
			maxOccurredAt: input.occurredAt,
			deployId: input.deployId,
			lastDeployId: input.deployId,
			seenDeployIds: new Set(),
			isResolved,
			regressEvidence: reopened ? { deployId: input.deployId, occurredAt: input.occurredAt } : null,
		};
		applyDelta(buf, input, delta, day);
		byId.set(row.id, buf);
		return {
			id: buf.id,
			occurrenceCount: buf.occurrenceCount,
			reopened,
			created: priorCount === 0,
		};
	};

	const flush = async (trx: Transaction<DB>): Promise<string[]> => {
		const reopenedIds: string[] = [];

		for (const buf of byId.values()) {
			if (buf.pendingExtra === 0) continue;

			const recorded = buf.regressEvidence ?? {
				deployId: buf.lastDeployId,
				occurredAt: buf.maxOccurredAt,
			};
			const regress = shouldRegressAny([...buf.seenDeployIds], buf.maxOccurredAt);
			const prior = await loadErrorGroupRegressionPrior(trx, buf.id);

			const updated = await trx
				.updateTable(TABLES.ErrorGroup)
				.set({
					occurrence_count: sql`${sql.ref(`${TABLES.ErrorGroup}.occurrence_count`)} + ${buf.pendingExtra}`,
					last_seen_at: sql`GREATEST(${sql.ref(`${TABLES.ErrorGroup}.last_seen_at`)}, ${buf.maxOccurredAt})`,
					// A deployment's resolution job can run AFTER we have ingested an error
					// from that deployment. If the group was still open during ingestion,
					// there was nothing to reopen; the delayed job could then incorrectly
					// resolve it despite evidence that the deployed fix did not work.
					// Store the newest deployment first_seen_at associated with any counted
					// occurrence so resolution can reject that deployment (or an older one).
					// MAX considers every deployment in this batch, including occurrences
					// counted without a saved event sample. GREATEST preserves evidence from
					// earlier batches when traffic from an older deployment arrives later.
					// Use deployment timestamps, not event timestamps: an old deployment
					// can still emit errors after the fixed deployment has gone live.
					latest_seen_deploy_at: sql`GREATEST(
						${sql.ref(`${TABLES.ErrorGroup}.latest_seen_deploy_at`)},
						(SELECT MAX(first_seen_at) FROM ${sql.table(TABLES.Deploy)}
						 WHERE id IN (${sql.join([...buf.seenDeployIds])}))
					)`,
					first_seen_at: sql`LEAST(${sql.ref(`${TABLES.ErrorGroup}.first_seen_at`)}, ${buf.minOccurredAt})`,
					first_deploy_id: sql`COALESCE(${sql.ref(`${TABLES.ErrorGroup}.first_deploy_id`)}, ${sql`${buf.deployId}`})`,
					...errorGroupRegressionSet(regress, recorded.occurredAt, recorded.deployId),
					daily_counts: applyDailyCountDeltas(buf.dailyDeltas)!,
					counts_by_release: applyReleaseCountDeltas(buf.releaseDeltas)!,
					environment_stats: applyEnvironmentStatsDeltas(buf.environmentDeltas)!,
					updated_at: new Date(),
				})
				.where('id', '=', buf.id)
				.where('project_id', '=', buf.projectId)
				.returning(['resolution_state'])
				.executeTakeFirst();

			if (updated) {
				const reopened = await recordReopenedIfFlipped(
					trx,
					prior,
					updated.resolution_state,
					buf.organizationId,
				);
				if (reopened) reopenedIds.push(buf.id);
			}

			buf.pendingExtra = 0;
			buf.dailyDeltas.clear();
			buf.releaseDeltas.clear();
		}

		return reopenedIds;
	};

	return { bump, flush };
};
