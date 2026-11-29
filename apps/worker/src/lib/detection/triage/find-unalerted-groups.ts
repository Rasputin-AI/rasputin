import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import type { AlertableGroup } from './triage-types';

const needsRegressionAlert = sql<boolean>`
	${sql.ref(`${TABLES.ErrorGroup}.error_alerted_at`)} is null
	or ${sql.ref(`${TABLES.ErrorGroup}.error_alerted_at`)} < ${sql.ref(`${TABLES.ErrorGroup}.regressed_at`)}
`;

export const findUnalertedValidGroup = async (
	errorGroupId: string,
	contextId: string,
): Promise<AlertableGroup | null> => {
	logger.debug('Finding unalerted valid group', contextId, { errorGroupId });

	const row = await db
		.selectFrom(TABLES.ErrorGroup)
		.select([
			'id',
			'organization_id',
			'project_id',
			'first_deploy_id',
			'first_seen_at',
			'occurrence_count',
		])
		.where('id', '=', errorGroupId)
		.where('classification', '=', 'valid')
		.where('error_alerted_at', 'is', null)
		.where((eb) =>
			eb.exists(
				eb
					.selectFrom(TABLES.Occurrence)
					.select('id')
					.whereRef('occurrences.error_group_id', '=', 'error_groups.id')
					.where('occurrences.environment', '=', 'production'),
			),
		)
		.executeTakeFirst();

	if (!row) return null;

	return {
		id: row.id,
		organization_id: row.organization_id,
		project_id: row.project_id,
		first_deploy_id: row.first_deploy_id,
		first_seen_at: row.first_seen_at,
		occurrence_count: Number(row.occurrence_count),
		trigger_reason: 'new_fingerprint' as const,
	};
};

export const findUnalertedValidGroups = async (contextId: string): Promise<AlertableGroup[]> => {
	logger.debug('Finding unalerted valid groups', contextId);

	const rows = await db
		.selectFrom(TABLES.ErrorGroup)
		.select([
			'id',
			'organization_id',
			'project_id',
			'first_deploy_id',
			'first_seen_at',
			'occurrence_count',
		])
		.where('classification', '=', 'valid')
		.where('error_alerted_at', 'is', null)
		.where((eb) =>
			eb.exists(
				eb
					.selectFrom(TABLES.Occurrence)
					.select('id')
					.whereRef('occurrences.error_group_id', '=', 'error_groups.id')
					.where('occurrences.environment', '=', 'production'),
			),
		)
		.orderBy('first_seen_at')
		.execute();

	logger.debug('Found unalerted valid groups', contextId, { groupCount: rows.length });

	return rows.map((row) => ({
		id: row.id,
		organization_id: row.organization_id,
		project_id: row.project_id,
		first_deploy_id: row.first_deploy_id,
		first_seen_at: row.first_seen_at,
		occurrence_count: Number(row.occurrence_count),
		trigger_reason: 'new_fingerprint' as const,
	}));
};

export const findUnalertedRegressionGroups = async (
	contextId: string,
): Promise<AlertableGroup[]> => {
	logger.debug('Finding unalerted regression groups', contextId);

	const rows = await db
		.selectFrom(TABLES.ErrorGroup)
		.select([
			'id',
			'organization_id',
			'project_id',
			'first_deploy_id',
			'first_seen_at',
			'occurrence_count',
			'regressed_in_deploy_id',
		])
		.where('regressed_at', 'is not', null)
		.where('classification', '=', 'valid')
		.where('regressed_in_deploy_id', 'is not', null)
		.where(needsRegressionAlert)
		.where((eb) =>
			eb.exists(
				eb
					.selectFrom(TABLES.Occurrence)
					.select('id')
					.whereRef('occurrences.error_group_id', '=', 'error_groups.id')
					.where('occurrences.environment', '=', 'production')
					.whereRef('occurrences.occurred_at', '>=', 'error_groups.regressed_at'),
			),
		)
		.execute();

	logger.debug('Found unalerted regression groups', contextId, { groupCount: rows.length });

	return rows.map((row) => ({
		id: row.id,
		organization_id: row.organization_id,
		project_id: row.project_id,
		first_deploy_id: row.regressed_in_deploy_id ?? row.first_deploy_id,
		first_seen_at: row.first_seen_at,
		occurrence_count: Number(row.occurrence_count),
		trigger_reason: 'regression' as const,
	}));
};
