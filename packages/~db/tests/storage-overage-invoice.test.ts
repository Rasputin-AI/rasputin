import { afterAll, beforeAll, beforeEach, describe, expect, mock, test } from 'bun:test';
import { resolve } from 'node:path';
import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import { GIB_BYTES } from '~core/constants';
import type { DB } from '../types';

const url = process.env.RESOLUTION_TEST_DATABASE_URL;
const schema = `storage_overage_${crypto.randomUUID().replaceAll('-', '')}`;
const repoRoot = resolve(import.meta.dir, '../../..');
const ORG = 'org';
const FROM = new Date('2026-03-01T00:00:00.000Z');
const TO = new Date('2026-03-01T01:00:00.000Z');

pg.types.setTypeParser(pg.types.builtins.NUMERIC, Number);

let pool: pg.Pool;
let database: Kysely<DB>;
let storageOverageInvoiceAmountCents: typeof import('../services/organization-usage-service/lib/storage-overage-invoice-amount-cents').storageOverageInvoiceAmountCents;
let claimStorageOverageInvoice: typeof import('../services/organization-usage-service/lib/claim-storage-overage-invoice').claimStorageOverageInvoice;

const query = (text: string, values?: unknown[]) => pool.query(text, values);

describe.skipIf(!url)('storage overage invoice', () => {
	beforeAll(async () => {
		pool = new pg.Pool({ connectionString: url, options: `-c search_path=${schema}` });
		await pool.query(`CREATE SCHEMA ${schema}`);
		await query(`
			CREATE TABLE organization (
				id text PRIMARY KEY,
				name text NOT NULL
			);
			CREATE TABLE organization_billing_settings (
				organization_id text PRIMARY KEY REFERENCES organization(id),
				metrics_storage_spend_limit_usd numeric(12,4)
			);
			CREATE TABLE organization_metrics_storage_sample (
				organization_id text NOT NULL REFERENCES organization(id),
				sampled_at timestamptz NOT NULL,
				used_bytes bigint NOT NULL,
				included_bytes bigint NOT NULL,
				plan text NOT NULL,
				period_start timestamptz,
				period_end timestamptz,
				spend_limit_usd numeric(12,4),
				PRIMARY KEY (organization_id, sampled_at)
			);
			CREATE TABLE organization_metrics_storage_invoice (
				organization_id text NOT NULL REFERENCES organization(id),
				period_start timestamptz NOT NULL,
				period_end timestamptz NOT NULL,
				amount_cents integer NOT NULL,
				stripe_invoice_id text,
				stripe_invoice_item_id text,
				settled_at timestamptz,
				PRIMARY KEY (organization_id, period_start)
			);
		`);
		database = new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });
		mock.module(resolve(repoRoot, 'packages/~db/client.ts'), () => ({ db: database, pool }));
		({ storageOverageInvoiceAmountCents } = await import(
			'../services/organization-usage-service/lib/storage-overage-invoice-amount-cents'
		));
		({ claimStorageOverageInvoice } = await import(
			'../services/organization-usage-service/lib/claim-storage-overage-invoice'
		));
	});

	beforeEach(async () => {
		await query(`
			TRUNCATE organization, organization_billing_settings,
				organization_metrics_storage_sample, organization_metrics_storage_invoice CASCADE
		`);
		await query(`INSERT INTO organization (id, name) VALUES ($1, 'Org')`, [ORG]);
		await query(
			`INSERT INTO organization_billing_settings (organization_id, metrics_storage_spend_limit_usd)
			 VALUES ($1, 0)`,
			[ORG],
		);
	});

	afterAll(async () => {
		if (!pool) return;
		await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
		await database.destroy();
	});

	test("caps a closed period with the sampled spend limit, not today's", async () => {
		await query(
			`INSERT INTO organization_metrics_storage_sample
				(organization_id, sampled_at, used_bytes, included_bytes, plan, period_start, period_end, spend_limit_usd)
			 VALUES ($1, $2, $3, 0, 'pro', $4, $5, 2.5)`,
			[ORG, FROM, GIB_BYTES, FROM, TO],
		);

		expect(await storageOverageInvoiceAmountCents(ORG, FROM, TO)).toBe(50);
	});

	test('resumes a pending claim when recalculated amount is zero', async () => {
		await query(
			`INSERT INTO organization_metrics_storage_invoice
				(organization_id, period_start, period_end, amount_cents)
			 VALUES ($1, $2, $3, 250)`,
			[ORG, FROM, TO],
		);

		expect(await claimStorageOverageInvoice(ORG, FROM, TO, 0)).toEqual({
			amountCents: 250,
			periodStart: FROM,
			periodEnd: TO,
			stripeInvoiceId: null,
			stripeInvoiceItemId: null,
		});
		expect(await claimStorageOverageInvoice(ORG, new Date('2026-04-01T00:00:00.000Z'), TO, 0)).toBe(
			null,
		);
	});
});
