import { TABLES } from '~core/constants';
import type { InstrumentationManifestContent } from '~core/data-types';
import { db } from '../../..';
import { instrumentationManifestFromStored } from './instrumentation-manifest-from-stored';

type InstrumentationManifestKey = {
	projectId: string;
	release: string;
};

export const findInstrumentationManifestByKey = async (
	key: InstrumentationManifestKey,
): Promise<InstrumentationManifestContent | null> => {
	const row = await db
		.selectFrom(TABLES.InstrumentationManifest)
		.select(['sources', 'source_roots', 'schema_version', 'verification'])
		.where('project_id', '=', key.projectId)
		.where('release', '=', key.release)
		.executeTakeFirst();

	if (!row) return null;
	return instrumentationManifestFromStored(row);
};
