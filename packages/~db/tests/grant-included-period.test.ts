import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import { TABLES } from '~core/constants';
import { utcMonthStart } from '~utils/date';
import { grantIncludedPeriod } from '../services/organization-usage-service/lib/grant-included-period';
import type { DB } from '../types';

const url = process.env.RESOLUTION_TEST_DATABASE_URL;
const schema = `grant_included_${crypto.randomUUID().replaceAll('-', '')}`;
const ORG = 'org';
const NOW = new Date('2026-11-21T12:00:00.000Z');
const MONTH_START = utcMonthStart(NOW);
const PRO_START = new Date('2026-11-10T00:00:00.000Z');
const PRO_END = new Date('2026-12-10T00:00:00.000Z');

pg.types.setTypeParser(pg.types.builtins.NUMERIC, Number);

let pool: pg.Pool;
let database: Kysely<DB>;

const query = (text: string, values?: unknown[]) => pool.query(text, values);

const available = async () => {
	const { rows } = await query(
		`SELECT included_available_usd, included_period_start
		 FROM organization_credit_account WHERE organization_id = $1`,
		[ORG],
	);
	return {
		available: Number(rows[0]?.included_available_usd ?? 0),
		periodStart: rows[0]?.included_period_start as Date | null,
	};
};

const grantCount = async (periodStart: Date) => {
	const { rows } = await query(
		`SELECT count(*)::int AS count FROM organization_credit_ledger
		 WHERE organization_id = $1 AND kind = 'included_grant'
		   AND idempotency_key = $2`,
		[ORG, `included_grant:${ORG}:${periodStart.toISOString()}`],
	);
	return Number(rows[0]?.count ?? 0);
};

describe.skipIf(!url)('grant included period', () => {
	beforeAll(async () => {
		pool = new pg.Pool({ connectionString: url, options: `-c search_path=${schema}` });
		await pool.query(`CREATE SCHEMA ${schema}`);
		await query(`
			CREATE TYPE organization_credit_ledger_kind AS ENUM (
				'included_grant', 'included_expire', 'purchase', 'debit', 'hold', 'hold_release', 'refund'
			);
			CREATE TYPE organization_credit_ledger_bucket AS ENUM ('included', 'purchased');
			CREATE TYPE organization_credit_ledger_source AS ENUM ('period', 'topup', 'llm', 'sandbox', 'hold');
			CREATE TABLE organization (
				id text PRIMARY KEY,
				name text NOT NULL,
				usage_exempt boolean NOT NULL DEFAULT false
			);
			CREATE TABLE organization_credit_account (
				organization_id text PRIMARY KEY REFERENCES organization(id),
				included_available_usd numeric(12,4) NOT NULL DEFAULT 0,
				purchased_available_usd numeric(12,4) NOT NULL DEFAULT 0,
				included_period_start timestamptz
			);
			CREATE TABLE organization_credit_ledger (
				id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
				organization_id text NOT NULL REFERENCES organization(id),
				kind organization_credit_ledger_kind NOT NULL,
				bucket organization_credit_ledger_bucket NOT NULL,
				source organization_credit_ledger_source NOT NULL,
				amount_usd numeric(12,4) NOT NULL,
				idempotency_key text NOT NULL UNIQUE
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
			CREATE FUNCTION record_organization_plan_transition() RETURNS trigger
			LANGUAGE plpgsql
			AS $$
			BEGIN
				IF NEW.plan IS DISTINCT FROM OLD.plan
					AND NEW."periodStart" IS NOT NULL
					AND NEW."periodEnd" IS NOT NULL
					AND NEW."referenceId" IS NOT NULL
					AND NEW."periodStart" IS NOT DISTINCT FROM OLD."periodStart"
				THEN
					INSERT INTO organization_plan_transition (
						organization_id, subscription_id, from_plan, to_plan, period_start, period_end
					) VALUES (
						NEW."referenceId", NEW.id, OLD.plan, NEW.plan, NEW."periodStart", NEW."periodEnd"
					)
					ON CONFLICT (organization_id, period_start, from_plan, to_plan) DO NOTHING;
				END IF;
				RETURN NEW;
			END;
			$$;
			CREATE TRIGGER subscription_record_plan_transition
			AFTER UPDATE OF plan ON subscription
			FOR EACH ROW
			EXECUTE PROCEDURE record_organization_plan_transition();
		`);
		database = new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });
	});

	beforeEach(async () => {
		await query(`
			TRUNCATE organization, organization_credit_account, organization_credit_ledger, subscription, organization_plan_transition CASCADE
		`);
		await query(`INSERT INTO organization (id, name) VALUES ($1, 'Org')`, [ORG]);
		await query(`INSERT INTO organization_credit_account (organization_id) VALUES ($1)`, [ORG]);
	});

	afterAll(async () => {
		if (!pool) return;
		await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
		await database.destroy();
	});

	test('returning to free in the same month does not duplicate credits or abort', async () => {
		await database.transaction().execute((trx) => grantIncludedPeriod(trx, ORG, NOW));
		expect(await grantCount(MONTH_START)).toBe(1);
		expect((await available()).available).toBe(1);

		await query(
			`INSERT INTO subscription ("referenceId", plan, status, "periodStart", "periodEnd")
			 VALUES ($1, 'pro', 'active', $2, $3)`,
			[ORG, PRO_START, PRO_END],
		);
		await database.transaction().execute((trx) => grantIncludedPeriod(trx, ORG, NOW));
		expect((await available()).available).toBe(10);

		await query(`UPDATE subscription SET status = 'canceled'`);
		await database.transaction().execute((trx) => grantIncludedPeriod(trx, ORG, NOW));
		await database.transaction().execute((trx) => grantIncludedPeriod(trx, ORG, NOW));

		expect(await grantCount(MONTH_START)).toBe(1);
		const wallet = await available();
		expect(wallet.available).toBe(0);
		expect(wallet.periodStart?.toISOString()).toBe(MONTH_START.toISOString());

		const account = await database
			.selectFrom(TABLES.OrganizationCreditAccount)
			.select('included_available_usd')
			.where('organization_id', '=', ORG)
			.executeTakeFirstOrThrow();
		expect(Number(account.included_available_usd)).toBe(0);
	});
});
