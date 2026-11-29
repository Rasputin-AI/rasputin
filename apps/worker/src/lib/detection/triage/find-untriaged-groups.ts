import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { TRIAGE_BATCH_LIMIT } from '../config/detection-config';
import type { UntriagedGroup } from './triage-types';

export const findUntriagedGroups = async (
	errorGroupId: string,
	contextId: string,
): Promise<UntriagedGroup[]> => {
	logger.debug('Finding untriaged groups', contextId, { errorGroupId });

	const seed = await db
		.selectFrom(TABLES.ErrorGroup)
		.select('project_id')
		.where('id', '=', errorGroupId)
		.executeTakeFirst();

	if (!seed) return [];

	const rows = await db
		.selectFrom(TABLES.ErrorGroup)
		.select([
			'id',
			'organization_id',
			'project_id',
			'fingerprint',
			'message',
			'culprit',
			'occurrence_count',
			'first_seen_at',
			'first_deploy_id',
		])
		.where('project_id', '=', seed.project_id)
		.where('triaged_at', 'is', null)
		.orderBy('first_seen_at')
		.limit(TRIAGE_BATCH_LIMIT)
		.execute();

	logger.debug('Found untriaged groups', contextId, {
		errorGroupId,
		projectId: seed.project_id,
		groupCount: rows.length,
	});

	return rows.map((row) => ({
		id: row.id,
		organization_id: row.organization_id,
		project_id: row.project_id,
		fingerprint: row.fingerprint,
		message: row.message,
		culprit: row.culprit,
		occurrence_count: Number(row.occurrence_count),
		first_seen_at: row.first_seen_at,
		first_deploy_id: row.first_deploy_id,
	}));
};
