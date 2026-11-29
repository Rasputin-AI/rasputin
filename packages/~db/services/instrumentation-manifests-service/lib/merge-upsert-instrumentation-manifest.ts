import type { Kysely, Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { InstrumentationManifestContent } from '~core/data-types';
import { buildManifestPathIndex } from '~core/lib/runtime-replay/manifest-path-index';
import { type DB, db } from '../../..';
import { toJsonb } from '../../../helpers';
import { instrumentationManifestFromStored } from './instrumentation-manifest-from-stored';
import { mergeInstrumentationManifestContent } from './merge-instrumentation-manifest-content';

export type MergeInstrumentationManifestInput = {
	organizationId: string;
	projectId: string;
	release: string;
	manifest: InstrumentationManifestContent;
};

const persistManifest = (manifest: InstrumentationManifestContent) => ({
	sources: toJsonb(manifest.sources),
	source_roots: toJsonb(manifest.sourceRoots ?? null),
	path_index: toJsonb(buildManifestPathIndex(manifest)),
	schema_version: manifest.schema_version,
	verification_status: manifest.verification?.status ?? null,
	verification: toJsonb(manifest.verification ?? null),
});

const mergeOn = async (
	trx: Kysely<DB> | Transaction<DB>,
	input: MergeInstrumentationManifestInput,
): Promise<{ id: string }> => {
	const now = new Date();

	// Claim the release before merging. A unique-violation exception would abort the transaction.
	await trx
		.insertInto(TABLES.InstrumentationManifest)
		.values({
			organization_id: input.organizationId,
			project_id: input.projectId,
			release: input.release,
			...persistManifest(input.manifest),
			updated_at: now,
		})
		.onConflict((conflict) => conflict.columns(['project_id', 'release']).doNothing())
		.execute();

	const existing = await trx
		.selectFrom(TABLES.InstrumentationManifest)
		.selectAll()
		.where('project_id', '=', input.projectId)
		.where('release', '=', input.release)
		.forUpdate()
		.executeTakeFirstOrThrow();

	const merged = mergeInstrumentationManifestContent(
		instrumentationManifestFromStored(existing),
		input.manifest,
	);

	await trx
		.updateTable(TABLES.InstrumentationManifest)
		.set({
			organization_id: input.organizationId,
			...persistManifest(merged),
			updated_at: now,
		})
		.where('id', '=', existing.id)
		.execute();

	return { id: existing.id };
};

export const mergeUpsertInstrumentationManifest = async (
	input: MergeInstrumentationManifestInput,
	trx?: Kysely<DB> | Transaction<DB>,
): Promise<{ id: string }> => {
	if (trx) return mergeOn(trx, input);
	return db.transaction().execute((inner) => mergeOn(inner, input));
};
