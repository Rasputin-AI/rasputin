import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';
import { generateRandomBase64UrlString, hashSensitiveValue } from '~utils/crypto';
import { formatProjectDsn } from './format-project-dsn';

export const insertProjectCredentials = async (
	trx: Transaction<DB>,
	projectId: string,
	projectName: string,
	pepper: string,
): Promise<{ apiKey: string; dsn: string }> => {
	const apiKey = `rp_${generateRandomBase64UrlString(32)}`;
	const publicKey = `rdn_${generateRandomBase64UrlString(32)}`;

	await trx
		.insertInto(TABLES.ProjectApiKey)
		.values({
			project_id: projectId,
			api_key_hash: hashSensitiveValue(apiKey, pepper),
			name: `${projectName} API Key`,
		})
		.execute();

	await trx
		.insertInto(TABLES.ProjectDsn)
		.values({
			project_id: projectId,
			public_key: publicKey,
		})
		.execute();

	return { apiKey, dsn: formatProjectDsn(publicKey, projectId) };
};
