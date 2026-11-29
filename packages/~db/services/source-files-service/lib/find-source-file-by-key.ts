import { TABLES } from '~core/constants';
import { db } from '../../..';
import type { SourceFileKey, SourceFileRow } from './source-files-service-types';

export const findSourceFileByKey = async (
	key: SourceFileKey,
	now = new Date(),
): Promise<SourceFileRow | null> => {
	const row = await db
		.selectFrom(TABLES.SourceFile)
		.selectAll()
		.where('project_id', '=', key.projectId)
		.where('release', '=', key.release)
		.where('path', '=', key.path)
		.where('expires_at', '>', now)
		.executeTakeFirst();

	return row ?? null;
};
