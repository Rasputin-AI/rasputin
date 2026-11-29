import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import { utcMonthStart } from '~utils/date';
import { recordSandboxWindow } from '../services/organization-usage-service/lib/record-sandbox-window';
import type { DB } from '../types';

const url = process.env.RESOLUTION_TEST_DATABASE_URL;
const schema = `sandbox_cleanup_${crypto.randomUUID().replaceAll('-', '')}`;
const repoRoot = resolve(import.meta.dir, '../../..');

pg.types.setTypeParser(pg.types.builtins.NUMERIC, Number);

const ORG = 'org';
const PROJECT = 'project';
const CONV = 'conv';
const INV = 'inv';
const WINDOW_START = new Date('2026-11-20T10:00:00.000Z');
const FIRST_END = new Date('2026-11-20T10:20:00.000Z');
const FINAL_END = new Date('2026-11-20T10:45:00.000Z');

let pool: pg.Pool;
let database: Kysely<DB>;

const query = (text: string, values?: unknown[]) => pool.query(text, values);

const seed = async (machineId: string | null) => {
	const periodStart = utcMonthStart(new Date());
	await query(
		`INSERT INTO organization (id, name, slug, "createdAt") VALUES ($1, 'Org', 'org', now())`,
		[ORG],
	);
	await query(`INSERT INTO project (id, organization_id, name) VALUES ($1, $2, 'App')`, [
		PROJECT,
		ORG,
	]);
	await query(
		`INSERT INTO conversations (id, organization_id, project_id, agent_key, status, boxd_machine_id)
		 VALUES ($1, $2, $3, 'agent', 'open', $4)`,
		[CONV, ORG, PROJECT, machineId],
	);
	await query(
		`INSERT INTO investigations (id, organization_id, project_id, conversation_id, status, claim_generation)
		 VALUES ($1, $2, $3, $4, 'running', 0)`,
		[INV, ORG, PROJECT, CONV],
	);
	await query(
		`INSERT INTO organization_credit_account
			(organization_id, included_available_usd, purchased_available_usd, included_period_start)
		 VALUES ($1, 1, 50, $2)`,
		[ORG, periodStart],
	);
	await query(
		`INSERT INTO organization_credit_ledger
			(organization_id, kind, bucket, source, amount_usd, idempotency_key)
		 VALUES ($1, 'included_grant', 'included', 'period', 1, $2)`,
		[ORG, `included_grant:${ORG}:${periodStart.toISOString()}`],
	);
};

const cleanupMachines = async () => {
	const { rows } = await query(`SELECT boxd_machine_id FROM organization_sandbox_cleanup`);
	return rows.map((row) => row.boxd_machine_id as string).sort();
};

const usageMicro = async (machineId: string) => {
	const { rows } = await query(
		`SELECT COALESCE(SUM(cost_micro), 0)::bigint AS cost_micro
		 FROM organization_sandbox_usage WHERE boxd_machine_id = $1`,
		[machineId],
	);
	return Number(rows[0]?.cost_micro ?? 0);
};

const sandboxDebitUsd = async () => {
	const { rows } = await query(
		`SELECT COALESCE(SUM(amount_usd), 0) AS amount_usd
		 FROM organization_credit_ledger WHERE source = 'sandbox' AND kind = 'debit'`,
	);
	return Number(rows[0]?.amount_usd ?? 0);
};

describe.skipIf(!url)(
	'project sandbox cleanup',
	() => {
		beforeAll(async () => {
			pool = new pg.Pool({ connectionString: url, options: `-c search_path=${schema}` });
			await pool.query(`CREATE SCHEMA ${schema}`);
			await query(`
			CREATE TYPE conversation_status AS ENUM ('closed', 'open');
			CREATE TYPE organization_credit_ledger_kind AS ENUM (
				'included_grant', 'included_expire', 'purchase', 'debit', 'hold', 'hold_release', 'refund'
			);
			CREATE TYPE organization_credit_ledger_bucket AS ENUM ('included', 'purchased');
			CREATE TYPE organization_credit_ledger_source AS ENUM ('period', 'topup', 'llm', 'sandbox', 'hold');

			CREATE TABLE organization (
				id text PRIMARY KEY,
				name text NOT NULL,
				slug text NOT NULL,
				"createdAt" timestamptz NOT NULL,
				usage_exempt boolean NOT NULL DEFAULT false
			);
			CREATE TABLE project (
				id text PRIMARY KEY,
				organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
				name text NOT NULL,
				UNIQUE (id, organization_id)
			);
			CREATE TABLE conversations (
				id text PRIMARY KEY,
				organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
				project_id text,
				agent_key text NOT NULL,
				status conversation_status NOT NULL DEFAULT 'open',
				boxd_machine_id text,
				UNIQUE (id, organization_id)
			);
			ALTER TABLE conversations
				ADD CONSTRAINT conversations_project_id_organization_id_fkey
				FOREIGN KEY (project_id, organization_id) REFERENCES project(id, organization_id)
				ON DELETE SET NULL (project_id);
			CREATE TABLE investigations (
				id text PRIMARY KEY,
				organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
				project_id text NOT NULL,
				conversation_id text,
				status text NOT NULL,
				claim_generation integer NOT NULL DEFAULT 0
			);
			ALTER TABLE investigations
				ADD CONSTRAINT investigations_project_id_fkey
				FOREIGN KEY (project_id) REFERENCES project(id) ON DELETE CASCADE;
			ALTER TABLE investigations
				ADD CONSTRAINT investigations_conversation_id_fkey
				FOREIGN KEY (conversation_id, organization_id) REFERENCES conversations(id, organization_id)
				ON DELETE SET NULL (conversation_id);
			CREATE TABLE organization_sandbox_usage (
				id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
				organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
				investigation_id text NOT NULL,
				boxd_machine_id text NOT NULL,
				window_start timestamptz NOT NULL,
				window_end timestamptz NOT NULL,
				cost_micro bigint NOT NULL,
				currency text NOT NULL DEFAULT 'USD',
				cost_usd numeric(12,4) NOT NULL,
				UNIQUE (boxd_machine_id, window_end)
			);
			ALTER TABLE organization_sandbox_usage
				ADD CONSTRAINT organization_sandbox_usage_investigation_id_fkey
				FOREIGN KEY (investigation_id) REFERENCES investigations(id) ON DELETE CASCADE;
			CREATE TABLE organization_credit_account (
				organization_id text PRIMARY KEY REFERENCES organization(id) ON DELETE CASCADE,
				included_available_usd numeric(12,4) NOT NULL DEFAULT 0,
				purchased_available_usd numeric(12,4) NOT NULL DEFAULT 0,
				included_period_start timestamptz
			);
			CREATE TABLE organization_credit_ledger (
				id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
				organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
				kind organization_credit_ledger_kind NOT NULL,
				bucket organization_credit_ledger_bucket NOT NULL,
				source organization_credit_ledger_source NOT NULL,
				amount_usd numeric(12,4) NOT NULL,
				idempotency_key text NOT NULL UNIQUE,
				investigation_id text REFERENCES investigations(id) ON DELETE SET NULL,
				conversation_message_id text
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
			CREATE TABLE organization_plan_transition (
				organization_id text NOT NULL REFERENCES organization(id),
				subscription_id text NOT NULL,
				from_plan text NOT NULL,
				to_plan text NOT NULL,
				period_start timestamptz NOT NULL,
				period_end timestamptz NOT NULL,
				detected_at timestamptz NOT NULL DEFAULT now(),
				effective_at timestamptz,
				PRIMARY KEY (organization_id, period_start, from_plan, to_plan)
			);
		`);
			const migration = await readFile(
				resolve(repoRoot, 'db/migrations/20261120160000_async_project_sandbox_cleanup.sql'),
				'utf8',
			);
			await query(migration.split('-- migrate:down')[0]!.replaceAll('public.', `${schema}.`));
			database = new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });
		});

		beforeEach(async () => {
			await query(`
			TRUNCATE organization, project, conversations, investigations,
				organization_sandbox_usage, organization_sandbox_cleanup,
				organization_credit_account, organization_credit_ledger, subscription
			CASCADE
		`);
		});

		afterAll(async () => {
			if (!pool) return;
			await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
			await database.destroy();
		});

		test('project delete cascades conversations and keeps machine cleanup plus usage history', async () => {
			await seed('machine-live');
			await query(
				`INSERT INTO organization_sandbox_usage
				(organization_id, investigation_id, boxd_machine_id, window_start, window_end, cost_micro, cost_usd)
			 VALUES ($1, $2, 'machine-live', $3, $4, 500000, 0.5)`,
				[ORG, INV, WINDOW_START, FIRST_END],
			);

			await query(`DELETE FROM project WHERE id = $1`, [PROJECT]);

			expect((await query(`SELECT id FROM project`)).rowCount).toBe(0);
			expect((await query(`SELECT id FROM conversations`)).rowCount).toBe(0);
			expect((await query(`SELECT id FROM investigations`)).rowCount).toBe(0);
			expect(await cleanupMachines()).toEqual(['machine-live']);

			const { rows } = await query(
				`SELECT investigation_id, cost_micro FROM organization_sandbox_usage WHERE boxd_machine_id = 'machine-live'`,
			);
			expect(rows).toHaveLength(1);
			expect(rows[0]?.investigation_id).toBeNull();
			expect(Number(rows[0]?.cost_micro)).toBe(500000);
		});

		test('a machine attached while project delete waits becomes a cleanup task', async () => {
			await seed(null);
			const attach = await pool.connect();
			const remove = await pool.connect();
			try {
				await attach.query('BEGIN');
				await attach.query(`SET LOCAL lock_timeout = '8s'`);
				await attach.query(`SELECT id FROM investigations WHERE id = $1 FOR UPDATE`, [INV]);

				const deleting = (async () => {
					await remove.query('BEGIN');
					await remove.query(`SET LOCAL lock_timeout = '8s'`);
					try {
						await remove.query(`DELETE FROM project WHERE id = $1`, [PROJECT]);
						await remove.query('COMMIT');
					} catch (error) {
						await remove.query('ROLLBACK');
						throw error;
					}
				})();

				await attach.query(
					`UPDATE conversations SET boxd_machine_id = $1 WHERE id = $2 AND status = 'open'`,
					['machine-race', CONV],
				);
				await attach.query('COMMIT');
				await deleting;

				expect(await cleanupMachines()).toEqual(['machine-race']);
				expect((await query(`SELECT id FROM conversations`)).rowCount).toBe(0);
			} finally {
				attach.release();
				remove.release();
			}
		});

		test('attachment after delete updates no conversation so provisioning must drop the machine', async () => {
			await seed(null);
			await query(`DELETE FROM project WHERE id = $1`, [PROJECT]);

			const attached = await query(
				`UPDATE conversations SET boxd_machine_id = $1 WHERE id = $2 AND status = 'open' RETURNING id`,
				['machine-late', CONV],
			);

			expect(attached.rowCount).toBe(0);
			expect(await cleanupMachines()).toEqual([]);
		});

		test('delayed sandbox usage after cascade charges the cumulative delta once', async () => {
			await seed('machine-bill');
			await query(`DELETE FROM project WHERE id = $1`, [PROJECT]);
			expect(await cleanupMachines()).toEqual(['machine-bill']);

			await recordSandboxWindow(
				{
					organizationId: ORG,
					machineId: 'machine-bill',
					windowStart: WINDOW_START,
					windowEnd: FIRST_END,
					costMicro: 2_000_000,
					currency: 'USD',
					usdPerUnit: 1,
				},
				database,
			);
			await recordSandboxWindow(
				{
					organizationId: ORG,
					machineId: 'machine-bill',
					windowStart: WINDOW_START,
					windowEnd: FINAL_END,
					costMicro: 5_000_000,
					currency: 'USD',
					usdPerUnit: 1,
				},
				database,
			);
			await recordSandboxWindow(
				{
					organizationId: ORG,
					machineId: 'machine-bill',
					windowStart: WINDOW_START,
					windowEnd: FINAL_END,
					costMicro: 5_000_000,
					currency: 'USD',
					usdPerUnit: 1,
				},
				database,
			);

			expect(await usageMicro('machine-bill')).toBe(5_000_000);
			expect(await sandboxDebitUsd()).toBe(5);
			expect(await cleanupMachines()).toEqual(['machine-bill']);
		});
	},
	{ timeout: 30_000 },
);
