import { CODE_SNIPPET_MISS_TTL_MS, TABLES } from '~core/constants';
import { db } from '../../..';
import type { SourceFileRow, UpsertSourceFileMissInput } from './source-files-service-types';

export const upsertSourceFileMiss = async (
	input: UpsertSourceFileMissInput,
): Promise<SourceFileRow> => {
	const now = input.now ?? new Date();
	const expiresAt = new Date(now.getTime() + CODE_SNIPPET_MISS_TTL_MS);

	return db
		.insertInto(TABLES.SourceFile)
		.values({
			organization_id: input.organizationId,
			project_id: input.projectId,
			release: input.release,
			path: input.path,
			content: null,
			fetched_at: now,
			expires_at: expiresAt,
		})
		.onConflict((oc) =>
			oc.columns(['project_id', 'release', 'path']).doUpdateSet({
				organization_id: input.organizationId,
				content: null,
				fetched_at: now,
				expires_at: expiresAt,
			}),
		)
		.returningAll()
		.executeTakeFirstOrThrow();
};
