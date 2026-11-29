import { sql } from 'kysely';
import { INSTRUMENTATION_MANIFEST_UPLOAD_RESERVATION_MS, TABLES } from '~core/constants';
import { db } from '../../..';
import { createUploadToken } from './hash-upload-token';

export const acquireInstrumentationManifestUploadReservation = async (input: {
	organizationId: string;
	projectId: string;
	release: string;
	fingerprint: string;
}): Promise<string | null> => {
	const { token, hash } = createUploadToken();
	const reservedUntil = sql<Date>`now() + ${INSTRUMENTATION_MANIFEST_UPLOAD_RESERVATION_MS} * interval '1 millisecond'`;

	const acquired = await db
		.insertInto(TABLES.InstrumentationManifestUpload)
		.values({
			organization_id: input.organizationId,
			project_id: input.projectId,
			release: input.release,
			fingerprint: input.fingerprint,
			status: 'pending',
			upload_token_hash: hash,
			reserved_until: reservedUntil,
			manifest_id: null,
			updated_at: sql<Date>`now()`,
		})
		.onConflict((conflict) =>
			conflict
				.columns(['project_id', 'release', 'fingerprint'])
				.doUpdateSet({
					organization_id: input.organizationId,
					status: 'pending',
					upload_token_hash: hash,
					reserved_until: reservedUntil,
					manifest_id: null,
					updated_at: sql<Date>`now()`,
				})
				.where(sql<boolean>`
					instrumentation_manifest_uploads.status is distinct from 'stored'
					and (
						instrumentation_manifest_uploads.reserved_until is null
						or instrumentation_manifest_uploads.reserved_until < now()
					)
				`),
		)
		.returning('id')
		.executeTakeFirst();

	return acquired ? token : null;
};
