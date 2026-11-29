import { type Kysely, sql, type Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import { sha256Hex } from '../../../../~utils/crypto';
import type { DB } from '../../..';

export const completeInstrumentationManifestUploadReservation = async (
	input: {
		organizationId: string;
		projectId: string;
		release: string;
		fingerprint: string;
		manifestId: string;
		uploadToken: string;
	},
	trx: Kysely<DB> | Transaction<DB>,
): Promise<void> => {
	await trx
		.updateTable(TABLES.InstrumentationManifestUpload)
		.set({
			organization_id: input.organizationId,
			status: 'stored',
			upload_token_hash: null,
			reserved_until: null,
			manifest_id: input.manifestId,
			updated_at: sql<Date>`now()`,
		})
		.where('project_id', '=', input.projectId)
		.where('release', '=', input.release)
		.where('fingerprint', '=', input.fingerprint)
		.where('status', '=', 'pending')
		.where('upload_token_hash', '=', sha256Hex(input.uploadToken))
		.execute();
};
