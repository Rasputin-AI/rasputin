import { isDeepStrictEqual } from 'node:util';
import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import {
	functionIdentityCanonicalJson,
	functionIdentityKey,
	validateFunctionIdentityDescriptor,
} from '~core/lib/function-metrics/function-identity';
import { toJsonb } from '../../../helpers';
import type {
	FunctionIdentityDescriptor,
	FunctionMetricsDeclaration,
} from '../../../schemas/function-metrics-declaration-schema';
import { functionIdentityColumns } from './function-identity-columns';
import type { FunctionMetricsExecutor } from './function-metrics-executor-type';

// Postgres parameter budgets; also fixes lock order across concurrent uploads.
const INSERT_CHUNK_SIZE = 500;

export type FunctionDeclarationInput = FunctionMetricsDeclaration & {
	display_name?: string | null;
	display_path?: string | null;
};

type FunctionCompatibility = {
	descriptor: FunctionIdentityDescriptor;
	source_range: unknown;
	implementation_fingerprint: string | null;
};

const assertCompatible = (left: FunctionCompatibility, right: FunctionCompatibility) => {
	if (
		functionIdentityCanonicalJson(left.descriptor) !==
		functionIdentityCanonicalJson(right.descriptor)
	) {
		throw new Error('function_descriptor_conflict');
	}

	const conflictingSourceRange =
		left.source_range !== null &&
		right.source_range !== null &&
		!isDeepStrictEqual(left.source_range, right.source_range);
	const conflictingFingerprint =
		left.implementation_fingerprint !== null &&
		right.implementation_fingerprint !== null &&
		left.implementation_fingerprint !== right.implementation_fingerprint;

	if (conflictingSourceRange || conflictingFingerprint) {
		throw new Error('function_version_conflict');
	}
};

const mergeDeclarations = (
	declarations: readonly FunctionDeclarationInput[],
): Map<string, FunctionDeclarationInput> => {
	const byKey = new Map<string, FunctionDeclarationInput>();

	for (const declaration of declarations) {
		if (functionIdentityKey(declaration.descriptor) !== declaration.logical_key) {
			throw new Error('function_descriptor_conflict');
		}

		const previous = byKey.get(declaration.logical_key);
		if (previous) assertCompatible(previous, declaration);

		byKey.set(declaration.logical_key, {
			...declaration,
			display_name: declaration.display_name ?? previous?.display_name ?? null,
			display_path: declaration.display_path ?? previous?.display_path ?? null,
			source_range: declaration.source_range ?? previous?.source_range ?? null,
			implementation_fingerprint:
				declaration.implementation_fingerprint ?? previous?.implementation_fingerprint ?? null,
		});
	}

	return byKey;
};

// Call inside the caller's transaction.
export const insertFunctions = async (
	executor: FunctionMetricsExecutor,
	input: {
		projectId: string;
		release: string;
		declarations: readonly FunctionDeclarationInput[];
	},
): Promise<Map<string, string>> => {
	const byKey = mergeDeclarations(input.declarations);
	const declarations = [...byKey.values()].sort((left, right) =>
		left.logical_key.localeCompare(right.logical_key),
	);
	const ids = new Map<string, string>();

	for (let offset = 0; offset < declarations.length; offset += INSERT_CHUNK_SIZE) {
		const chunk = declarations.slice(offset, offset + INSERT_CHUNK_SIZE);
		const inserted = await executor
			.insertInto(TABLES.Function)
			.values(
				chunk.map((declaration) => ({
					project_id: input.projectId,
					release: input.release,
					logical_key: declaration.logical_key,
					display_name: declaration.display_name ?? null,
					display_path: declaration.display_path ?? null,
					source_range: declaration.source_range ? toJsonb(declaration.source_range) : null,
					implementation_fingerprint: declaration.implementation_fingerprint,
					...functionIdentityColumns(declaration.descriptor),
				})),
			)
			.onConflict((conflict) =>
				conflict
					.columns(['project_id', 'logical_key', 'release'])
					// Enrich display metadata and fill missing version metadata without changing identity.
					.doUpdateSet({
						display_name: sql`coalesce(excluded.display_name, functions.display_name)`,
						display_path: sql`coalesce(excluded.display_path, functions.display_path)`,
						source_range: sql`coalesce(functions.source_range, excluded.source_range)`,
						implementation_fingerprint: sql`coalesce(functions.implementation_fingerprint, excluded.implementation_fingerprint)`,
					})
					.where(sql<boolean>`
						functions.descriptor = excluded.descriptor
						AND (functions.source_range IS NULL OR excluded.source_range IS NULL OR functions.source_range = excluded.source_range)
						AND (functions.implementation_fingerprint IS NULL OR excluded.implementation_fingerprint IS NULL OR functions.implementation_fingerprint = excluded.implementation_fingerprint)
						AND ((functions.source_range IS NULL AND excluded.source_range IS NOT NULL)
							OR (functions.implementation_fingerprint IS NULL AND excluded.implementation_fingerprint IS NOT NULL)
							OR (excluded.display_name IS NOT NULL AND functions.display_name IS DISTINCT FROM excluded.display_name)
							OR (excluded.display_path IS NOT NULL AND functions.display_path IS DISTINCT FROM excluded.display_path))
					`),
			)
			.returning(['id', 'logical_key'])
			.execute();

		for (const row of inserted) ids.set(row.logical_key, row.id);

		const missingKeys = chunk
			.filter((declaration) => !ids.has(declaration.logical_key))
			.map((declaration) => declaration.logical_key);
		if (missingKeys.length === 0) continue;

		const existing = await executor
			.selectFrom(TABLES.Function)
			.select(['id', 'logical_key', 'descriptor', 'source_range', 'implementation_fingerprint'])
			.where('project_id', '=', input.projectId)
			.where('release', '=', input.release)
			.where('logical_key', 'in', missingKeys)
			.execute();

		for (const row of existing) {
			const declaration = byKey.get(row.logical_key);
			const parsed = validateFunctionIdentityDescriptor(row.descriptor);
			if (!declaration || !parsed.ok) throw new Error('function_descriptor_conflict');

			assertCompatible(declaration, {
				descriptor: parsed.descriptor,
				source_range: row.source_range,
				implementation_fingerprint: row.implementation_fingerprint,
			});
			ids.set(row.logical_key, row.id);
		}

		if (existing.length !== missingKeys.length) throw new Error('function_descriptor_conflict');
	}

	return ids;
};
