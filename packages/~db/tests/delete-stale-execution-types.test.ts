import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import { deleteStaleExecutionTypes } from '../services/execution-types-service/lib/delete-stale-execution-types';
import type { DB } from '../types';

const url = process.env.RESOLUTION_TEST_DATABASE_URL;
const schema = `stale_execution_types_${crypto.randomUUID().replaceAll('-', '')}`;

const ORG = 'org';
const PROJECT = 'project';
const STALE_TYPE = 'type-stale';
const LIVE_TYPE = 'type-live';
const CUTOFF = new Date('2026-08-23T00:00:00.000Z');

let pool: pg.Pool;
let database: Kysely<DB>;

const query = (text: string, values?: unknown[]) => pool.query(text, values);

const usedBytes = async () => {
	const { rows } = await query(
		`SELECT used_bytes FROM organization_metrics_storage WHERE organization_id = $1`,
		[ORG],
	);
	return Number(rows[0]?.used_bytes ?? 0);
};

const remainingMetricBytes = async () => {
	const { rows } = await query(`
		SELECT COALESCE(SUM(bytes), 0)::bigint AS bytes FROM (
			SELECT pg_column_size(m.*) AS bytes FROM function_metrics_1m AS m
			UNION ALL
			SELECT pg_column_size(m.*) FROM function_metrics_daily AS m
			UNION ALL
			SELECT pg_column_size(m.*) FROM execution_metrics_1m AS m
			UNION ALL
			SELECT pg_column_size(m.*) FROM execution_metrics_daily AS m
		) AS metric_bytes
	`);
	return Number(rows[0]?.bytes ?? 0);
};

const insertType = async (id: string, lastSeenAt: string) => {
	await query(
		`INSERT INTO execution_types (
			id, project_id, environment, execution_key, organization_id, kind, last_seen_at
		) VALUES ($1, $2, 'production', $1, $3, 'http', $4)`,
		[id, PROJECT, ORG, lastSeenAt],
	);
};

const insertMetrics = async (executionTypeId: string) => {
	await query(
		`INSERT INTO function_metrics_1m (project_id, environment, execution_type_id, payload)
		 VALUES ($1, 'production', $2, $3)`,
		[PROJECT, executionTypeId, `fn-1m:${executionTypeId}`],
	);
	await query(
		`INSERT INTO function_metrics_daily (project_id, environment, execution_type_id, payload)
		 VALUES ($1, 'production', $2, $3)`,
		[PROJECT, executionTypeId, `fn-day:${executionTypeId}`],
	);
	await query(
		`INSERT INTO execution_metrics_1m (project_id, environment, execution_type_id, payload)
		 VALUES ($1, 'production', $2, $3)`,
		[PROJECT, executionTypeId, `ex-1m:${executionTypeId}`],
	);
	await query(
		`INSERT INTO execution_metrics_daily (project_id, environment, execution_type_id, payload)
		 VALUES ($1, 'production', $2, $3)`,
		[PROJECT, executionTypeId, `ex-day:${executionTypeId}`],
	);
};

describe.skipIf(!url)('delete stale execution types', () => {
	beforeAll(async () => {
		pool = new pg.Pool({ connectionString: url, options: `-c search_path=${schema}` });
		await pool.query(`CREATE SCHEMA ${schema}`);
		await query(`
			CREATE TYPE environment AS ENUM ('local', 'staging', 'production');
			CREATE TABLE organization (
				id text PRIMARY KEY,
				name text NOT NULL,
				usage_exempt boolean NOT NULL DEFAULT false
			);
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
			CREATE TABLE organization_billing_settings (
				organization_id text PRIMARY KEY REFERENCES organization(id),
				metrics_storage_spend_limit_usd numeric(12,4)
			);
			CREATE TABLE subscription (
				id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
				"referenceId" text,
				plan text,
				status text,
				"periodStart" timestamptz,
				"periodEnd" timestamptz,
				"planChangedAt" timestamptz,
				"cancelAtPeriodEnd" boolean,
				"cancelAt" timestamptz,
				"stripeSubscriptionId" text,
				"stripeScheduleId" text
			);
			CREATE TABLE execution_types (
				id text PRIMARY KEY,
				project_id text NOT NULL REFERENCES project(id),
				environment environment NOT NULL,
				execution_key text NOT NULL,
				organization_id text NOT NULL,
				kind text NOT NULL,
				last_seen_at timestamptz
			);
			CREATE TABLE function_metrics_1m (
				id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
				project_id text NOT NULL,
				environment environment NOT NULL,
				execution_type_id text NOT NULL,
				payload text
			);
			CREATE TABLE function_metrics_daily (
				project_id text NOT NULL,
				environment environment NOT NULL,
				execution_type_id text NOT NULL,
				payload text
			);
			CREATE TABLE execution_metrics_1m (
				id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
				project_id text NOT NULL,
				environment environment NOT NULL,
				execution_type_id text NOT NULL,
				payload text
			);
			CREATE TABLE execution_metrics_daily (
				project_id text NOT NULL,
				environment environment NOT NULL,
				execution_type_id text NOT NULL,
				payload text
			);
		`);
		database = new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });
	});

	beforeEach(async () => {
		await query(`
			TRUNCATE organization, project, organization_metrics_storage, organization_billing_settings,
				subscription, execution_types, function_metrics_1m, function_metrics_daily,
				execution_metrics_1m, execution_metrics_daily CASCADE
		`);
		await query(`INSERT INTO organization (id, name) VALUES ($1, 'Org')`, [ORG]);
		await query(`INSERT INTO project (id, organization_id, name) VALUES ($1, $2, 'App')`, [
			PROJECT,
			ORG,
		]);
		await query(
			`INSERT INTO organization_metrics_storage (organization_id, used_bytes) VALUES ($1, 0)`,
			[ORG],
		);
	});

	afterAll(async () => {
		if (!pool) return;
		await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
		await database.destroy();
	});

	test('subtracts cascaded metric bytes and leaves live types', async () => {
		await insertType(STALE_TYPE, '2026-08-01T00:00:00.000Z');
		await insertType(LIVE_TYPE, '2026-11-01T00:00:00.000Z');
		await insertMetrics(STALE_TYPE);
		await insertMetrics(LIVE_TYPE);

		const totalBytes = await remainingMetricBytes();
		await query(`UPDATE organization_metrics_storage SET used_bytes = $1`, [totalBytes]);

		const deleted = await deleteStaleExecutionTypes(database, { cutoff: CUTOFF, limit: 1000 });
		expect(deleted).toBe(1);

		const remainingTypes = await query(`SELECT id FROM execution_types ORDER BY id`);
		expect(remainingTypes.rows.map((row) => row.id)).toEqual([LIVE_TYPE]);

		const remainingMetrics = await query(`
			SELECT execution_type_id FROM function_metrics_1m
			UNION ALL SELECT execution_type_id FROM function_metrics_daily
			UNION ALL SELECT execution_type_id FROM execution_metrics_1m
			UNION ALL SELECT execution_type_id FROM execution_metrics_daily
		`);
		expect(remainingMetrics.rowCount).toBe(4);
		expect(remainingMetrics.rows.every((row) => row.execution_type_id === LIVE_TYPE)).toBe(true);

		expect(await usedBytes()).toBe(await remainingMetricBytes());
		expect(await usedBytes()).toBeGreaterThan(0);
		expect(await usedBytes()).toBeLessThan(totalBytes);
	});
});
