import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';
import type { Environment } from '~db/schemas/schema-primitives';

export type DeployRow = {
	id: string;
	release: string;
	first_seen_at: Date | string;
	notified_at: Date | string | null;
};

export const readDeployState = async (
	trx: Transaction<DB>,
	projectId: string,
	environment: Environment,
	release: string,
	at: Date,
): Promise<{ forRelease: DeployRow | undefined; tip: DeployRow | undefined }> => {
	const forRelease =
		(await trx
			.selectFrom(TABLES.Deploy)
			.select(['id', 'release', 'first_seen_at', 'notified_at'])
			.where('project_id', '=', projectId)
			.where('environment', '=', environment)
			.where('release', '=', release)
			.where('first_seen_at', '<=', at)
			.orderBy('first_seen_at', 'desc')
			.limit(1)
			.executeTakeFirst()) ??
		// Client clocks lie — prefer earliest row for this release over a silent null.
		(await trx
			.selectFrom(TABLES.Deploy)
			.select(['id', 'release', 'first_seen_at', 'notified_at'])
			.where('project_id', '=', projectId)
			.where('environment', '=', environment)
			.where('release', '=', release)
			.orderBy('first_seen_at', 'asc')
			.limit(1)
			.executeTakeFirst());

	const tip = await trx
		.selectFrom(TABLES.Deploy)
		.select(['id', 'release', 'first_seen_at', 'notified_at'])
		.where('project_id', '=', projectId)
		.where('environment', '=', environment)
		.orderBy('first_seen_at', 'desc')
		.limit(1)
		.executeTakeFirst();

	return { forRelease, tip };
};
