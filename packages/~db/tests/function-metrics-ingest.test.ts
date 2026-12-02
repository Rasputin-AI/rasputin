import { afterAll, beforeAll, describe, expect, mock, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import { INSTRUMENTATION_MANIFEST_SCHEMA_VERSION, TABLES } from '~core/constants';
import type { InstrumentationManifestContent } from '~core/data-types';
import { functionIdentityKey } from '~core/lib/function-metrics/function-identity';
import { validateFunctionMetricsBatch } from '~core/lib/function-metrics/function-metrics-batch';
import { instrumentationManifestSourceKey } from '~core/lib/instrumentation-manifest/instrumentation-manifest-source-key';
import { isRecord } from '../../~utils/is-record';
import { toJsonb } from '../helpers';
import type {
	FunctionIdentityDescriptor,
	FunctionMetricsDeclaration,
} from '../schemas/function-metrics-declaration-schema';
import { FunctionMetrics } from '../services/function-metrics-service';
import type { DB } from '../types';

const url =
	process.env.FUNCTION_METRICS_TEST_DATABASE_URL ?? process.env.RESOLUTION_TEST_DATABASE_URL;
const schema = `function_metrics_ingest_${crypto.randomUUID().replaceAll('-', '')}`;
const repoRoot = resolve(import.meta.dir, '../../..');
const fixtures = resolve(repoRoot, 'packages/~core/lib/function-metrics/fixtures');
const OBSERVED_AT = new Date('2026-11-01T12:40:00.000Z');
const ORG = 'org-a';
const COLLIDING_BATCH_ID = '22222222-2222-4222-8222-000000000009';
const DISTINCT_BATCH_ID = '22222222-2222-4222-8222-00000000000a';

const PROJECT = {
	count: 'p-count',
	same: 'p-same',
	conflict: 'p-conflict',
	rollback: 'p-rollback',
	distinct: 'p-distinct',
	timing: 'p-timing',
	production: 'p-production',
	dupMin: 'p-dup-min',
	immutable: 'p-immutable',
	twoBuild: 'p-two-build',
	replicas: 'p-replicas',
	manifestFirst: 'p-manifest-first',
	metricsFirst: 'p-metrics-first',
	manifestConcurrent: 'p-manifest-concurrent',
	manifestEnrichment: 'p-manifest-enrichment',
	manifestLarge: 'p-manifest-large',
	sampled: 'p-sampled',
	list: 'p-list',
} as const;

const INVALID_FIXTURES = [
	'invalid-dictionary-index',
	'invalid-late-bucket',
	'invalid-future-bucket',
	'invalid-execution-key',
	'invalid-not-object',
	'invalid-unknown-format',
	'invalid-full-timing-mismatch',
	'invalid-sampled-overcount',
] as const;

let pool: pg.Pool;
let database: Kysely<DB>;
let mergeUpsertInstrumentationManifest: typeof import('../services/instrumentation-manifests-service/lib/merge-upsert-instrumentation-manifest').mergeUpsertInstrumentationManifest;

const readFixture = async (name: string) =>
	new Uint8Array(await readFile(resolve(fixtures, `${name}.json`)));

const rewrite = (bytes: Uint8Array, patch: (value: Record<string, unknown>) => void) => {
	const parsed = JSON.parse(new TextDecoder().decode(bytes));
	if (!isRecord(parsed)) throw new Error('fixture is not an object');
	patch(parsed);
	return new TextEncoder().encode(JSON.stringify(parsed));
};

const ingest = (projectId: string, decodedBytes: Uint8Array) =>
	FunctionMetrics.ingestBatch(database, {
		projectId,
		organizationId: ORG,
		decodedBytes,
		observedAt: OBSERVED_AT,
	});

const startedTotal = async (projectId: string) => {
	const rows = await database
		.selectFrom(TABLES.FunctionMetrics1m)
		.select('started_calls')
		.where('project_id', '=', projectId)
		.execute();
	return rows.reduce((sum, row) => sum + BigInt(row.started_calls), 0n);
};

const receiptCount = async (projectId: string) => {
	const rows = await database
		.selectFrom(TABLES.MetricBatch)
		.select('batch_id')
		.where('project_id', '=', projectId)
		.execute();
	return rows.length;
};

const manifestFor = (
	declarations: FunctionMetricsDeclaration[],
): InstrumentationManifestContent => {
	const sources = new Map<string, InstrumentationManifestContent['sources'][number]>();
	for (const declaration of declarations) {
		if (declaration.descriptor.identity_kind !== 'stable') continue;
		const packageName = declaration.descriptor.package_name ?? undefined;
		const packageRelativePath = declaration.descriptor.path;
		sources.set(instrumentationManifestSourceKey({ packageName, packageRelativePath }), {
			packageRelativePath,
			...(packageName ? { packageName } : {}),
		});
	}
	return {
		schema_version: INSTRUMENTATION_MANIFEST_SCHEMA_VERSION,
		sources: [...sources.values()],
	};
};

const inventoryFixture = async () => {
	const bytes = await readFixture('valid-timing-full');
	const result = validateFunctionMetricsBatch(JSON.parse(new TextDecoder().decode(bytes)), {
		observedAt: OBSERVED_AT,
		decodedByteLength: bytes.byteLength,
	});
	if (!result.ok) throw new Error('invalid fixture');
	return { bytes, batch: result.batch, manifest: manifestFor(result.batch.functions) };
};

const uploadManifest = (projectId: string, manifest: InstrumentationManifestContent) =>
	mergeUpsertInstrumentationManifest({
		projectId,
		organizationId: ORG,
		release: 'abcdef1',
		manifest,
	});

const functionRows = (projectId: string) =>
	database
		.selectFrom(TABLES.Function)
		.selectAll()
		.where('project_id', '=', projectId)
		.orderBy('id')
		.execute();

describe.skipIf(!url)('function metrics ingest', () => {
	beforeAll(async () => {
		pool = new pg.Pool({ connectionString: url, options: `-c search_path=${schema}` });
		database = new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });
		await pool.query(`CREATE SCHEMA ${schema}`);
		await pool.query(`
			CREATE TYPE environment AS ENUM ('local', 'staging', 'production');
			CREATE TABLE organization (id text PRIMARY KEY, name text NOT NULL);
			CREATE TABLE project (
				id text PRIMARY KEY,
				organization_id text NOT NULL REFERENCES organization(id),
				name text NOT NULL
			);
			CREATE TABLE organization_metrics_storage (
				organization_id text PRIMARY KEY REFERENCES organization(id),
				used_bytes bigint NOT NULL DEFAULT 0,
				paused_at timestamptz
			);
			CREATE TABLE instrumentation_manifests (
				id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
				organization_id text NOT NULL,
				project_id text NOT NULL REFERENCES project(id),
				release text NOT NULL, sources jsonb NOT NULL DEFAULT '[]'::jsonb,
				source_roots jsonb, schema_version integer NOT NULL,
				path_index jsonb NOT NULL, verification_status text, verification jsonb,
				created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL,
				UNIQUE (project_id, release)
			);
			CREATE TABLE execution_types (
				id text NOT NULL,
				project_id text NOT NULL REFERENCES project(id) ON DELETE CASCADE,
				environment environment NOT NULL,
				execution_key text NOT NULL,
				organization_id text NOT NULL,
				kind text NOT NULL,
				http_method text,
				route text,
				name text,
				first_seen_at timestamptz,
				last_seen_at timestamptz,
				PRIMARY KEY (project_id, environment, execution_key),
				UNIQUE (id)
			);
		`);
		const migration = await readFile(
			resolve(repoRoot, 'db/migrations/20261101160000_function_metrics.sql'),
			'utf8',
		);
		const up = migration.split('-- migrate:down')[0];
		if (!up) throw new Error('migration');
		await pool.query(up.replaceAll('public.', `${schema}.`));
		await pool.query(`
			ALTER TABLE functions
			    ADD COLUMN display_name text,
			    ADD COLUMN display_path text
		`);
		const dailyMigration = await readFile(
			resolve(repoRoot, 'db/migrations/20261107180000_function_metrics_daily.sql'),
			'utf8',
		);
		await pool.query(
			dailyMigration.split('-- migrate:down')[0]!.replaceAll('public.', `${schema}.`),
		);
		const sampledMigration = await readFile(
			resolve(repoRoot, 'db/migrations/20261109180000_function_metrics_sampled.sql'),
			'utf8',
		);
		await pool.query(
			sampledMigration.split('-- migrate:down')[0]!.replaceAll('public.', `${schema}.`),
		);

		mock.module(resolve(repoRoot, 'packages/~db/client.ts'), () => ({ db: database, pool }));
		({ mergeUpsertInstrumentationManifest } = await import(
			'../services/instrumentation-manifests-service/lib/merge-upsert-instrumentation-manifest'
		));

		const projectIds = [...Object.values(PROJECT), ...INVALID_FIXTURES.map((name) => `p-${name}`)];
		await pool.query(`
			INSERT INTO organization (id, name) VALUES ('${ORG}', 'Org');
			INSERT INTO project (id, organization_id, name) VALUES
				${projectIds.map((id) => `('${id}', '${ORG}', '${id}')`).join(',\n\t\t\t\t')};
		`);
	});

	afterAll(async () => {
		if (!pool) return;
		await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
		await database.destroy();
	});

	test('first ingest stores counts and an exact retry is a duplicate', async () => {
		const bytes = await readFixture('valid-timing-production');
		expect(await ingest(PROJECT.count, bytes)).toEqual({ ok: true, duplicate: false });
		expect(await ingest(PROJECT.count, bytes)).toEqual({ ok: true, duplicate: true });
		expect(await startedTotal(PROJECT.count)).toBe(4n);
		expect(await receiptCount(PROJECT.count)).toBe(1);

		const types = await database
			.selectFrom(TABLES.ExecutionType)
			.select(['execution_key', 'kind', 'http_method', 'route'])
			.where('project_id', '=', PROJECT.count)
			.execute();
		expect(types).toEqual([
			{
				execution_key: 'http:GET:/payments/:id',
				kind: 'http',
				http_method: 'GET',
				route: '/payments/:id',
			},
		]);
	});

	test('first metrics ingest registers functions and a source inventory does not', async () => {
		const { bytes, manifest } = await inventoryFixture();
		await uploadManifest(PROJECT.manifestFirst, manifest);
		expect(await functionRows(PROJECT.manifestFirst)).toHaveLength(0);
		expect(await ingest(PROJECT.manifestFirst, bytes)).toEqual({ ok: true, duplicate: false });
		expect(await functionRows(PROJECT.manifestFirst)).toHaveLength(2);
		expect(await startedTotal(PROJECT.manifestFirst)).toBe(12n);
		await uploadManifest(PROJECT.manifestFirst, manifest);
		expect(await functionRows(PROJECT.manifestFirst)).toHaveLength(2);
	});

	test('metrics can arrive first and a later source inventory does not add uncalled functions', async () => {
		const { bytes, batch, manifest } = await inventoryFixture();
		expect(await ingest(PROJECT.metricsFirst, bytes)).toEqual({ ok: true, duplicate: false });
		const first = batch.functions[0];
		if (first?.descriptor.identity_kind !== 'stable') throw new Error('fixture');
		const extra = {
			...first,
			runtime_id: 'rf_not_called',
			descriptor: { ...first.descriptor, binding_name: 'notCalledYet', path: 'src/uncalled.ts' },
			logical_key: functionIdentityKey({
				...first.descriptor,
				binding_name: 'notCalledYet',
				path: 'src/uncalled.ts',
			}),
		};
		await uploadManifest(PROJECT.metricsFirst, {
			...manifest,
			sources: [...manifest.sources, ...manifestFor([extra]).sources],
		});
		expect(await functionRows(PROJECT.metricsFirst)).toHaveLength(2);
		expect(await startedTotal(PROJECT.metricsFirst)).toBe(12n);
	});

	test('a later sparse metrics upload cannot erase source ranges from the first ingest', async () => {
		const { bytes } = await inventoryFixture();
		expect(await ingest(PROJECT.manifestEnrichment, bytes)).toEqual({
			ok: true,
			duplicate: false,
		});
		const after = await functionRows(PROJECT.manifestEnrichment);
		expect(after.find((row) => row.identity_kind === 'stable')?.source_range).not.toBeNull();
		const sparse = rewrite(bytes, (value) => {
			if (!Array.isArray(value.functions)) throw new Error('fixture');
			for (const fn of value.functions) {
				fn.source_range = null;
				fn.implementation_fingerprint = null;
			}
			value.batch_id = '22222222-2222-4222-8222-0000000000e1';
		});
		expect(await ingest(PROJECT.manifestEnrichment, sparse)).toEqual({
			ok: true,
			duplicate: false,
		});
		expect(await functionRows(PROJECT.manifestEnrichment)).toEqual(after);
	});

	test('concurrent source inventory and metrics retries share function rows', async () => {
		const { bytes, manifest } = await inventoryFixture();
		await Promise.all([
			uploadManifest(PROJECT.manifestConcurrent, manifest),
			uploadManifest(PROJECT.manifestConcurrent, manifest),
			ingest(PROJECT.manifestConcurrent, bytes).then((result) => expect(result.ok).toBe(true)),
			ingest(PROJECT.manifestConcurrent, bytes).then((result) => expect(result.ok).toBe(true)),
		]);
		expect(await functionRows(PROJECT.manifestConcurrent)).toHaveLength(2);
		expect(await startedTotal(PROJECT.manifestConcurrent)).toBe(12n);
	});

	test('a large source inventory does not register functions', async () => {
		const { batch } = await inventoryFixture();
		const first = batch.functions[0];
		if (first?.descriptor.identity_kind !== 'stable') throw new Error('fixture');
		const declarations = Array.from({ length: 1001 }, (_, index) => {
			const next = {
				...first.descriptor,
				binding_name: `function${index}`,
				path: `src/f${index}.ts`,
			};
			return {
				...first,
				runtime_id: `rf_inventory_${index}`,
				descriptor: next,
				logical_key: functionIdentityKey(next),
			};
		});
		await uploadManifest(PROJECT.manifestLarge, manifestFor(declarations));
		expect(await functionRows(PROJECT.manifestLarge)).toHaveLength(0);
		expect(await startedTotal(PROJECT.manifestLarge)).toBe(0n);
	});

	test('concurrent identical retries merge once', async () => {
		const bytes = await readFixture('valid-timing-production');
		const [first, second] = await Promise.all([
			ingest(PROJECT.same, bytes),
			ingest(PROJECT.same, bytes),
		]);
		expect(first.ok && second.ok).toBe(true);
		const duplicates = [first, second].filter((result) => result.ok && result.duplicate);
		const inserted = [first, second].filter((result) => result.ok && !result.duplicate);
		expect(inserted).toHaveLength(1);
		expect(duplicates).toHaveLength(1);
		expect(await startedTotal(PROJECT.same)).toBe(4n);
		expect(await receiptCount(PROJECT.same)).toBe(1);
	});

	test('a different digest under the same batch id is a conflict', async () => {
		const original = await readFixture('valid-timing-production');
		expect(await ingest(PROJECT.conflict, original)).toEqual({ ok: true, duplicate: false });

		const colliding = rewrite(original, (value) => {
			const minutes = value.minutes;
			if (!Array.isArray(minutes) || !isRecord(minutes[0])) throw new Error('fixture');
			minutes[0].started_calls = 99;
		});
		expect(await ingest(PROJECT.conflict, colliding)).toEqual({
			ok: false,
			status: 'conflict',
			code: 'batch_conflict',
		});
		expect(await startedTotal(PROJECT.conflict)).toBe(4n);
		expect(await receiptCount(PROJECT.conflict)).toBe(1);
	});

	test('a rolled-back batch leaves no receipt and can be retried', async () => {
		const original = await readFixture('valid-timing-production');
		expect(await ingest(PROJECT.rollback, original)).toEqual({ ok: true, duplicate: false });

		const colliding = rewrite(original, (value) => {
			value.batch_id = COLLIDING_BATCH_ID;
			const functions = value.functions;
			if (!Array.isArray(functions) || !isRecord(functions[0])) throw new Error('fixture');
			functions[0].implementation_fingerprint = `fp1_${'c'.repeat(64)}`;
		});
		expect(await ingest(PROJECT.rollback, colliding)).toEqual({
			ok: false,
			status: 'conflict',
			code: 'function_version_conflict',
		});
		expect(await startedTotal(PROJECT.rollback)).toBe(4n);
		expect(await receiptCount(PROJECT.rollback)).toBe(1);

		const retry = rewrite(original, (value) => {
			value.batch_id = COLLIDING_BATCH_ID;
		});
		expect(await ingest(PROJECT.rollback, retry)).toEqual({ ok: true, duplicate: false });
		expect(await startedTotal(PROJECT.rollback)).toBe(8n);
		expect(await receiptCount(PROJECT.rollback)).toBe(2);
	});

	test('concurrent distinct batches add into one bucket', async () => {
		const firstBytes = await readFixture('valid-timing-production');
		const secondBytes = rewrite(firstBytes, (value) => {
			value.batch_id = DISTINCT_BATCH_ID;
		});
		const [first, second] = await Promise.all([
			ingest(PROJECT.distinct, firstBytes),
			ingest(PROJECT.distinct, secondBytes),
		]);
		expect(first).toEqual({ ok: true, duplicate: false });
		expect(second).toEqual({ ok: true, duplicate: false });
		expect(await startedTotal(PROJECT.distinct)).toBe(8n);
		expect(await receiptCount(PROJECT.distinct)).toBe(2);
	});

	test('ingests distinct builds, environments, and projects', async () => {
		expect(await ingest(PROJECT.timing, await readFixture('valid-timing-full'))).toEqual({
			ok: true,
			duplicate: false,
		});
		expect(await ingest(PROJECT.production, await readFixture('valid-timing-production'))).toEqual({
			ok: true,
			duplicate: false,
		});
		expect(
			await ingest(
				PROJECT.dupMin,
				rewrite(await readFixture('valid-duplicate-minute'), (value) => {
					value.release = 'abcdef1';
				}),
			),
		).toEqual({
			ok: true,
			duplicate: false,
		});

		expect(await startedTotal(PROJECT.timing)).toBe(12n);
		expect(await startedTotal(PROJECT.production)).toBe(4n);
		expect(await startedTotal(PROJECT.dupMin)).toBe(3n);

		const timing = await database
			.selectFrom(TABLES.FunctionMetrics1m)
			.select(['environment', 'measurement_format'])
			.where('project_id', '=', PROJECT.timing)
			.execute();
		expect(timing).toHaveLength(2);
		expect(timing.every((row) => row.environment === 'staging')).toBe(true);
		expect(timing.every((row) => row.measurement_format === 'timing_full_v1')).toBe(true);
	});

	test('ingests sampled timing with unmeasured completions', async () => {
		expect(await ingest(PROJECT.sampled, await readFixture('valid-timing-sampled'))).toEqual({
			ok: true,
			duplicate: false,
		});
		const rows = await database
			.selectFrom(TABLES.FunctionMetrics1m)
			.select([
				'completed_calls',
				'duration_sample_count',
				'invalid_timing_count',
				'measurement_format',
			])
			.where('project_id', '=', PROJECT.sampled)
			.execute();
		expect(rows.length).toBeGreaterThan(0);
		expect(rows.every((row) => row.measurement_format === 'timing_sampled_v1')).toBe(true);
		expect(
			rows.some(
				(row) =>
					BigInt(row.duration_sample_count) + BigInt(row.invalid_timing_count) <
					BigInt(row.completed_calls),
			),
		).toBe(true);
	});

	test('eight producers merge stable and fallback functions, while releases remain separate', async () => {
		const fixture = await readFixture('valid-timing-full');
		for (let index = 1; index <= 8; index++) {
			const bytes = rewrite(fixture, (value) => {
				const suffix = String(index).padStart(12, '0');
				value.producer_id = `11111111-1111-4111-8111-${suffix}`;
				value.batch_id = `22222222-2222-4222-8222-${suffix}`;
			});
			expect(await ingest(PROJECT.replicas, bytes)).toEqual({ ok: true, duplicate: false });
			expect(await ingest(PROJECT.replicas, bytes)).toEqual({ ok: true, duplicate: true });
		}
		const functions = await database
			.selectFrom(TABLES.Function)
			.select(['id', 'identity_kind'])
			.where('project_id', '=', PROJECT.replicas)
			.execute();
		expect(functions).toHaveLength(2);
		expect(functions.map((row) => row.identity_kind).sort()).toEqual(['release_scoped', 'stable']);
		expect(await startedTotal(PROJECT.replicas)).toBe(96n);
		expect(await receiptCount(PROJECT.replicas)).toBe(8);

		const nextRelease = rewrite(fixture, (value) => {
			value.release = 'abcdef2';
			value.batch_id = '22222222-2222-4222-8222-000000000009';
		});
		expect(await ingest(PROJECT.replicas, nextRelease)).toEqual({ ok: true, duplicate: false });
		const versions = await database
			.selectFrom(TABLES.Function)
			.select('id')
			.where('project_id', '=', PROJECT.replicas)
			.execute();
		expect(versions).toHaveLength(4);
	});

	test('a missing release is rejected without writes', async () => {
		const bytes = rewrite(await readFixture('valid-timing-production'), (value) => {
			value.release = null;
		});
		expect(await ingest(PROJECT.immutable, bytes)).toMatchObject({ ok: false, status: 'invalid' });
		expect(await receiptCount(PROJECT.immutable)).toBe(0);
	});

	for (const name of INVALID_FIXTURES) {
		test(`${name} is rejected without writes`, async () => {
			const result = await ingest(`p-${name}`, await readFixture(name));
			expect(result.ok).toBe(false);
			if (!result.ok) expect(result.status).toBe('invalid');
			expect(await startedTotal(`p-${name}`)).toBe(0n);
			expect(await receiptCount(`p-${name}`)).toBe(0);
		});
	}

	test('releases preserve source metadata and producers merge into the same function version', async () => {
		const first = await readFixture('valid-timing-production');
		const second = rewrite(first, (value) => {
			value.batch_id = '22222222-2222-4222-8222-0000000000b1';
			value.producer_id = '11111111-1111-4111-8111-111111111112';

			value.release = 'abcdef2';
			const functions = value.functions;
			if (!Array.isArray(functions) || !isRecord(functions[0])) throw new Error('fixture');
			functions[0].implementation_fingerprint = `fp1_${'d'.repeat(64)}`;
			if (!isRecord(functions[0].source_range)) throw new Error('fixture');
			functions[0].source_range.start_line = 154;
		});
		const renamed = rewrite(first, (value) => {
			value.batch_id = '22222222-2222-4222-8222-0000000000b2';
			value.producer_id = '11111111-1111-4111-8111-111111111113';

			const functions = value.functions;
			if (!Array.isArray(functions) || !isRecord(functions[0])) throw new Error('fixture');
			const descriptor: FunctionIdentityDescriptor = {
				identity_version: 1,
				identity_kind: 'stable',
				source_basis: 'repository',
				package_name: null,
				path: 'services/payments/src/billing/create-payment.ts',
				scopes: [{ kind: 'class', name: 'PaymentService' }],
				declaration_kind: 'method',
				binding_name: 'fetchPayment',
				is_static: false,
			};
			functions[0].descriptor = descriptor;
			functions[0].logical_key = functionIdentityKey(descriptor);
			functions[0].runtime_id = 'rf_renamedPayment0000000001';
			functions[0].implementation_fingerprint = `fp1_${'e'.repeat(64)}`;
		});

		expect(await ingest(PROJECT.twoBuild, first)).toEqual({ ok: true, duplicate: false });
		expect(await ingest(PROJECT.twoBuild, first)).toEqual({ ok: true, duplicate: true });
		expect(await ingest(PROJECT.twoBuild, second)).toEqual({ ok: true, duplicate: false });
		expect(await ingest(PROJECT.twoBuild, renamed)).toEqual({ ok: true, duplicate: false });

		const replica = rewrite(first, (value) => {
			value.batch_id = '22222222-2222-4222-8222-0000000000b3';
			value.producer_id = '11111111-1111-4111-8111-111111111114';
		});
		expect(await ingest(PROJECT.twoBuild, replica)).toEqual({ ok: true, duplicate: false });
		const functions = await database
			.selectFrom(TABLES.Function)
			.select(['id', 'logical_key', 'release', 'source_range', 'implementation_fingerprint'])
			.where('project_id', '=', PROJECT.twoBuild)
			.orderBy('release')
			.execute();
		expect(functions).toHaveLength(3);
		const original = functions.find(
			(row) =>
				row.release === 'abcdef1' && row.implementation_fingerprint !== `fp1_${'e'.repeat(64)}`,
		);
		const updated = functions.find((row) => row.release === 'abcdef2');
		expect(original?.logical_key).toBe(updated?.logical_key);
		expect(original?.id).not.toBe(updated?.id);
		expect(original?.source_range).toMatchObject({ start_line: 152 });
		expect(updated?.source_range).toMatchObject({ start_line: 154 });
		expect(original?.implementation_fingerprint).not.toBe(updated?.implementation_fingerprint);
		const metrics = await database
			.selectFrom(TABLES.FunctionMetrics1m)
			.select(['function_id', 'started_calls'])
			.where('project_id', '=', PROJECT.twoBuild)
			.execute();
		expect(metrics.find((row) => row.function_id === original?.id)?.started_calls).toBe('8');
		expect(metrics.find((row) => row.function_id === updated?.id)?.started_calls).toBe('4');
		expect(await startedTotal(PROJECT.twoBuild)).toBe(16n);
		expect(await receiptCount(PROJECT.twoBuild)).toBe(4);
	});

	test('list returns observed functions first and still includes unobserved identities', async () => {
		const { bytes, batch, manifest } = await inventoryFixture();
		const payment = batch.functions[0];
		const unnamed = batch.functions[1];
		if (!payment || !unnamed) throw new Error('fixture');
		await uploadManifest(PROJECT.list, manifest);
		expect(await ingest(PROJECT.list, bytes)).toEqual({ ok: true, duplicate: false });

		await database
			.insertInto(TABLES.Function)
			.values({
				project_id: PROJECT.list,
				identity_version: 1,
				logical_key: 'ab'.repeat(32),
				release: 'abcdef1',
				identity_kind: 'stable',
				descriptor: toJsonb({
					identity_version: 1,
					identity_kind: 'stable',
					source_basis: 'repository',
					package_name: null,
					path: 'src/uncalled.ts',
					scopes: [],
					declaration_kind: 'function',
					binding_name: 'uncalledHelper',
					is_static: false,
				}),
				path: 'src/uncalled.ts',
				binding_name: 'uncalledHelper',
				declaration_kind: 'function',
				is_static: false,
			})
			.execute();

		const query = FunctionMetrics.resolveListQuery(
			{
				projectId: PROJECT.list,
				environment: 'staging',
				range: '30d',
				sort: 'calls',
				q: '',
				activity: 'all',
			},
			undefined,
			OBSERVED_AT,
		);
		if (!query) throw new Error('window');

		const payload = await FunctionMetrics.list(database, { ...query, organizationId: ORG });
		expect(payload.items.map((item) => item.logical_key)).toEqual([
			payment.logical_key,
			unnamed.logical_key,
			'ab'.repeat(32),
		]);
		expect(payload.items.map((item) => item.binding_name)).toEqual([
			'getPaymentDetails',
			null,
			'uncalledHelper',
		]);
		expect(payload.items[0]?.started_calls).toBe('10');
		expect(payload.items[0]?.p95_duration_ms).not.toBeNull();
		expect(payload.items[1]?.started_calls).toBe('2');
		expect(payload.items[2]?.started_calls).toBeNull();

		const namedQuery = FunctionMetrics.resolveListQuery(
			{
				projectId: PROJECT.list,
				environment: 'staging',
				range: '30d',
				sort: 'calls',
				q: '',
				named: true,
				activity: 'all',
			},
			undefined,
			OBSERVED_AT,
		);
		if (!namedQuery) throw new Error('window');

		const namedPayload = await FunctionMetrics.list(database, {
			...namedQuery,
			organizationId: ORG,
		});
		expect(namedPayload.items.map((item) => item.binding_name)).toEqual([
			'getPaymentDetails',
			'uncalledHelper',
		]);
	});
});
