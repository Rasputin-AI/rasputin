import { TABLES } from '~core/constants';
import type { InstrumentationManifestContent } from '~core/data-types';
import { sha256Hex } from '../../../../~utils/crypto';
import { db } from '../../..';
import { completeInstrumentationManifestUploadReservation } from './complete-instrumentation-manifest-upload-reservation';
import { mergeUpsertInstrumentationManifest } from './merge-upsert-instrumentation-manifest';

export const persistInstrumentationManifestUpload = async (input: {
	organizationId: string;
	projectId: string;
	release: string;
	fingerprint: string;
	uploadToken: string;
	manifest?: InstrumentationManifestContent;
}): Promise<{ id: string } | null> =>
	db.transaction().execute(async (trx) => {
		const owned = await trx
			.selectFrom(TABLES.InstrumentationManifestUpload)
			.select('id')
			.where('project_id', '=', input.projectId)
			.where('release', '=', input.release)
			.where('fingerprint', '=', input.fingerprint)
			.where('status', '=', 'pending')
			.where('upload_token_hash', '=', sha256Hex(input.uploadToken))
			.forUpdate()
			.executeTakeFirst();

		if (!owned) return null;

		let id: string;
		if (input.manifest) {
			({ id } = await mergeUpsertInstrumentationManifest(
				{
					organizationId: input.organizationId,
					projectId: input.projectId,
					release: input.release,
					manifest: input.manifest,
				},
				trx,
			));
		} else {
			const existing = await trx
				.selectFrom(TABLES.InstrumentationManifest)
				.select('id')
				.where('project_id', '=', input.projectId)
				.where('release', '=', input.release)
				.executeTakeFirst();

			if (!existing) return null;
			id = existing.id;
		}

		await completeInstrumentationManifestUploadReservation(
			{
				organizationId: input.organizationId,
				projectId: input.projectId,
				release: input.release,
				fingerprint: input.fingerprint,
				manifestId: id,
				uploadToken: input.uploadToken,
			},
			trx,
		);

		return { id };
	});
