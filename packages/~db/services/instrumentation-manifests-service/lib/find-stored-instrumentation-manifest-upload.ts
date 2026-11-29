import { TABLES } from '~core/constants';
import type { SourceVerification } from '~core/data-types';
import { unavailableSourceVerification } from '~core/lib/instrumentation-manifest/unavailable-source-verification';
import { db } from '../../..';
import { instrumentationManifestVerificationSchema } from '../../../schemas/instrumentation-manifest-schema';

const verificationOf = (value: unknown): SourceVerification => {
	const parsed = instrumentationManifestVerificationSchema.safeParse(value);
	return parsed.success ? parsed.data : unavailableSourceVerification();
};

export const findStoredInstrumentationManifestUpload = async (input: {
	projectId: string;
	release: string;
	fingerprint: string;
}): Promise<SourceVerification | null> => {
	const row = await db
		.selectFrom(TABLES.InstrumentationManifestUpload)
		.innerJoin(
			TABLES.InstrumentationManifest,
			`${TABLES.InstrumentationManifest}.id`,
			`${TABLES.InstrumentationManifestUpload}.manifest_id`,
		)
		.select(`${TABLES.InstrumentationManifest}.verification as verification`)
		.where(`${TABLES.InstrumentationManifestUpload}.project_id`, '=', input.projectId)
		.where(`${TABLES.InstrumentationManifestUpload}.release`, '=', input.release)
		.where(`${TABLES.InstrumentationManifestUpload}.fingerprint`, '=', input.fingerprint)
		.where(`${TABLES.InstrumentationManifestUpload}.status`, '=', 'stored')
		.executeTakeFirst();

	if (!row) return null;

	return verificationOf(row.verification);
};
