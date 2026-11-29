import { TABLES } from '~core/constants';
import type { ManifestPathIndex } from '~core/lib/runtime-replay/manifest-path-index';
import { db } from '../../..';
import { manifestPathIndexSchema } from '../../../schemas/schema-primitives';

type InstrumentationManifestKey = {
	projectId: string;
	release: string;
};

export const findInstrumentationManifestPathIndexByKey = async (
	key: InstrumentationManifestKey,
): Promise<ManifestPathIndex | null> => {
	const row = await db
		.selectFrom(TABLES.InstrumentationManifest)
		.select('path_index')
		.where('project_id', '=', key.projectId)
		.where('release', '=', key.release)
		.executeTakeFirst();

	if (!row) return null;
	const parsed = manifestPathIndexSchema.safeParse(row.path_index);
	return parsed.success ? parsed.data : null;
};
