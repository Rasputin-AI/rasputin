import { randomUUID } from 'node:crypto';
import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';
import { SEMANTIC_ERROR_GROUP_FINGERPRINT_PREFIX } from '../constants';

type InsertErrorGroupInput = {
	organizationId: string;
	projectId: string;
	message: string;
	errorType: string;
	errorCode: string | null;
	culprit: string | null;
	deployId: string;
	occurredAt: Date;
};

export const insertErrorGroup = async (
	trx: Kysely<DB>,
	input: InsertErrorGroupInput,
): Promise<string> => {
	const id = randomUUID();
	const message = input.message.trim();
	await trx
		.insertInto(TABLES.ErrorGroup)
		.values({
			id,
			organization_id: input.organizationId,
			project_id: input.projectId,
			fingerprint: `${SEMANTIC_ERROR_GROUP_FINGERPRINT_PREFIX}${id}`,
			message,
			error_type: input.errorType,
			error_code: input.errorCode,
			culprit: input.culprit,
			first_seen_at: input.occurredAt,
			last_seen_at: input.occurredAt,
			first_deploy_id: input.deployId,
			occurrence_count: 0,
			daily_counts: {},
			environment_stats: {},
			counts_by_release: {},
		})
		.execute();

	return id;
};
