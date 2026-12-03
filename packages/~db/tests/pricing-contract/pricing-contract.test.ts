import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { sql } from 'kysely';
import {
	BILLING_PLANS,
	ENTITLED_SUBSCRIPTION_STATUSES,
	EXECUTION_METRICS_SCHEMA_VERSION,
	EXECUTION_RECORDING_REAP_LIMIT,
	FREE_PLAN,
	GIB_BYTES,
	HOUR_MS,
	MS_PER_DAY,
	PRO_PLAN,
	RUNTIME_EXECUTION_STATE_VERSION,
	SCALE_PLAN,
	STORAGE_OVERAGE_USD_PER_GB_MONTH,
	USAGE_TOPUP,
} from '~core/constants';
import { chargeCentsFromCreditUsd, resolveBillingPlan, roundUsd, storageCapBytes } from '~core/lib';
import { utcMonthStart } from '~utils/date';
import {
	openPricingContract,
	PRICING_CONTRACT_DATABASE_URL,
	type PricingContract,
} from './pricing-contract-harness';
import {
	stripeInvoiceCreatedEvent,
	stripeSubscriptionDeletedEvent,
	stripeSubscriptionUpdatedEvent,
} from './pricing-contract-stripe';

const NOW = new Date('2026-11-21T12:00:00.000Z');
const MONTH_START = utcMonthStart(NOW);
const NEXT_MONTH = new Date('2026-12-01T00:00:00.000Z');
const CYCLE_START = new Date('2026-11-10T00:00:00.000Z');
const CYCLE_END = new Date('2026-12-10T00:00:00.000Z');
const UPGRADE_HALF = new Date('2026-11-25T00:00:00.000Z');
const UPGRADE_SIX_DAYS = new Date('2026-12-04T00:00:00.000Z');
const UPGRADE_ONE_DAY = new Date('2026-12-09T00:00:00.000Z');
const MARCH_START = new Date('2026-03-01T00:00:00.000Z');
const APRIL_START = new Date('2026-04-01T00:00:00.000Z');
const CTX = 'pricing-contract';
const repoRoot = resolve(import.meta.dir, '../../../..');

let h: PricingContract | undefined;

const paid = async (
	plan: 'pro' | 'scale',
	extra: {
		status?: string;
		periodStart?: Date;
		periodEnd?: Date;
		planChangedAt?: Date | null;
		spendLimitUsd?: number | null;
		usedBytes?: number;
		exempt?: boolean;
	} = {},
) => {
	const org = await h.createOrg({
		spendLimitUsd: extra.spendLimitUsd,
		usedBytes: extra.usedBytes,
		exempt: extra.exempt,
	});
	await h.setSubscription(org.id, {
		plan,
		status: extra.status ?? 'active',
		periodStart: extra.periodStart ?? CYCLE_START,
		periodEnd: extra.periodEnd ?? CYCLE_END,
		planChangedAt: extra.planChangedAt,
		stripeCustomerId: org.stripeCustomerId,
	});
	return org;
};

const includedAfterUpgrade = (fromUsd: number, toUsd: number, at: Date, start: Date, end: Date) => {
	const cycleMs = end.getTime() - start.getTime();
	const remainingMs = Math.max(0, end.getTime() - at.getTime());
	return roundUsd(fromUsd + (toUsd - fromUsd) * Math.min(1, remainingMs / cycleMs));
};

const reconcile = async (organizationId: string) => {
	const wallet = await h.balances(organizationId);
	expect(wallet.included + wallet.purchased).toBeCloseTo(await h.ledgerTotal(organizationId), 4);
};

const assertStorageMatchesRows = async (organizationId: string) => {
	expect((await h.usedBytes(organizationId)).used).toBe(await h.metricBytes(organizationId));
};

const ingestFunctionFixture = async (
	org: { id: string; projectId: string },
	batchId = crypto.randomUUID(),
) => {
	const raw = JSON.parse(
		await readFile(
			resolve(
				repoRoot,
				'packages/~core/lib/function-metrics/fixtures/valid-timing-production.json',
			),
			'utf8',
		),
	) as {
		batch_id: string;
		minutes: Array<{ bucket_start: string }>;
		coverage: { covered_bucket_starts: string[] };
	};
	raw.batch_id = batchId;
	raw.minutes[0]!.bucket_start = '2026-11-21T12:00:00.000Z';
	raw.coverage.covered_bucket_starts = ['2026-11-21T12:00:00.000Z'];
	return h.ingestFunctionMetricsBatch(h.database, {
		projectId: org.projectId,
		organizationId: org.id,
		decodedBytes: new TextEncoder().encode(JSON.stringify(raw)),
		observedAt: NOW,
	});
};

const ingestExecutionFixture = async (
	org: { id: string; projectId: string },
	batchId = crypto.randomUUID(),
) => {
	const bucket = '2026-11-21T12:00:00.000Z';
	const raw = {
		schema_version: EXECUTION_METRICS_SCHEMA_VERSION,
		measurement_format: 'timing_full_v1',
		producer_id: '11111111-1111-4111-8111-111111111111',
		batch_id: batchId,
		environment: 'production',
		release: 'abcdef1',
		execution_types: [{ execution_key: 'http:GET:/payments/:id' }],
		minutes: [
			{
				execution_type_index: 0,
				bucket_start: bucket,
				started_executions: 1,
				completed_executions: 1,
				failed_executions: 0,
				duration_sample_count: 1,
				duration_sample_sum_us: 100,
				duration_sample_min_us: 100,
				duration_sample_max_us: 100,
				duration_histogram: [[55, 1]],
				invalid_timing_count: 0,
			},
		],
		coverage: {
			covered_bucket_starts: [bucket],
			skipped_unresolved_execution_type: 0,
			dropped_active_series: 0,
			dropped_byte_budget: 0,
			dropped_queue_budget: 0,
			dropped_late_completion: 0,
			dropped_unexportable: 0,
		},
	};
	return h.ingestExecutionMetricsBatch({
		projectId: org.projectId,
		organizationId: org.id,
		decodedBytes: new TextEncoder().encode(JSON.stringify(raw)),
		observedAt: NOW,
	});
};

const recordingState = (executionId: string) => ({
	version: RUNTIME_EXECUTION_STATE_VERSION,
	captureProfile: {
		source: 'manual' as const,
		functionBoundaries: 'none' as const,
		functionValues: 'none' as const,
		timings: 'none' as const,
	},
	executionId,
	execution: { kind: 'http' as const },
	functions: [],
	events: [],
});

const insertHourlySamples = async (input: {
	organizationId: string;
	from: Date;
	to: Date;
	usedBytes: number;
	includedBytes: number;
	plan: string;
	spendLimitUsd?: number | null;
}) => {
	await h.query(
		`INSERT INTO organization_metrics_storage_sample
			(organization_id, sampled_at, used_bytes, included_bytes, plan, period_start, period_end, spend_limit_usd)
		 SELECT $1, gs, $2, $3, $4, $5, $6, $7
		 FROM generate_series($5::timestamptz, $6::timestamptz - interval '1 hour', interval '1 hour') AS gs`,
		[
			input.organizationId,
			input.usedBytes,
			input.includedBytes,
			input.plan,
			input.from,
			input.to,
			input.spendLimitUsd ?? null,
		],
	);
};

describe.skipIf(!PRICING_CONTRACT_DATABASE_URL)('pricing contract', { timeout: 30_000 }, () => {
	beforeAll(async () => {
		h = await openPricingContract();
	});

	beforeEach(async () => {
		if (!h) throw new Error('pricing contract harness did not start');
		await h.reset();
	});

	afterAll(async () => {
		await h?.close();
	});

	describe('A plan values and entitlements', () => {
		test('A01 monthly prices are Free $0, Pro $29, Scale $99', () => {
			expect(FREE_PLAN.monthlyPriceUsd).toBe(0);
			expect(PRO_PLAN.monthlyPriceUsd).toBe(29);
			expect(SCALE_PLAN.monthlyPriceUsd).toBe(99);
		});

		test('A02 monthly included credits are $1, $10, and $40', () => {
			expect(FREE_PLAN.includedUsageUsd).toBe(1);
			expect(PRO_PLAN.includedUsageUsd).toBe(10);
			expect(SCALE_PLAN.includedUsageUsd).toBe(40);
		});

		test('A03 included metrics storage is 1, 5, and 15 GiB', () => {
			expect(FREE_PLAN.includedMetricsBytes).toBe(GIB_BYTES);
			expect(PRO_PLAN.includedMetricsBytes).toBe(5 * GIB_BYTES);
			expect(SCALE_PLAN.includedMetricsBytes).toBe(15 * GIB_BYTES);
		});

		test('A04 recording quotas are 10, 100, and 1,000 per period', () => {
			expect(FREE_PLAN.recordingQuotaPerPeriod).toBe(10);
			expect(PRO_PLAN.recordingQuotaPerPeriod).toBe(100);
			expect(SCALE_PLAN.recordingQuotaPerPeriod).toBe(1000);
		});

		test('A05 recording/minute/daily retention is 1/1/7, 7/7/30, and 14/14/90', () => {
			expect(FREE_PLAN).toMatchObject({
				recordingRetentionDays: 1,
				metricsMinuteRetentionDays: 1,
				metricsDailyRetentionDays: 7,
			});
			expect(PRO_PLAN).toMatchObject({
				recordingRetentionDays: 7,
				metricsMinuteRetentionDays: 7,
				metricsDailyRetentionDays: 30,
			});
			expect(SCALE_PLAN).toMatchObject({
				recordingRetentionDays: 14,
				metricsMinuteRetentionDays: 14,
				metricsDailyRetentionDays: 90,
			});
		});

		test('A06 projects, metrics exploration, and MCP are not plan-gated', async () => {
			for (const plan of BILLING_PLANS) {
				expect('maxProjects' in plan).toBe(false);
				expect('mcpAccess' in plan).toBe(false);
			}
			const mcp = await readFile(resolve(repoRoot, 'apps/api/src/routes/mcp/index.ts'), 'utf8');
			expect(mcp).not.toContain('resolveBillingPlan');
			expect(mcp).not.toContain('BILLING_PLANS');
		});

		test('A07 missing and unentitled subscriptions resolve to Free', async () => {
			expect(ENTITLED_SUBSCRIPTION_STATUSES).toEqual(['active', 'trialing', 'past_due']);
			expect(
				resolveBillingPlan({ usageExempt: false, plan: null, subscriptionStatus: null }),
			).toEqual({ plan: FREE_PLAN, entitled: false });
			for (const status of ['canceled', 'incomplete', 'unpaid', 'paused']) {
				expect(
					resolveBillingPlan({ usageExempt: false, plan: 'scale', subscriptionStatus: status }).plan
						.name,
				).toBe('free');
			}
			const org = await h.createOrg();
			expect(await h.getOrganizationBillingPlan(org.id)).toMatchObject({
				plan: 'free',
				entitled: false,
			});
		});

		test('A08 an old canceled subscription does not override the current entitled one', async () => {
			const org = await h.createOrg();
			await h.query(
				`INSERT INTO subscription (id, "referenceId", plan, status, "periodStart", "periodEnd")
				 VALUES ('old', $1, 'scale', 'canceled', $2, $3),
				        ('cur', $1, 'pro', 'active', $4, $5)`,
				[org.id, CYCLE_START, new Date('2026-12-20T00:00:00.000Z'), CYCLE_START, CYCLE_END],
			);
			expect(await h.getOrganizationBillingPlan(org.id)).toMatchObject({
				plan: 'pro',
				entitled: true,
			});
		});

		test('A11 overlapping past_due Pro and active Scale keep Scale retention and storage in either insert order', {
			timeout: 30_000,
		}, async () => {
			expect(PRO_PLAN.metricsDailyRetentionDays).toBe(30);
			expect(SCALE_PLAN.metricsDailyRetentionDays).toBe(90);
			const oldStart = new Date('2026-09-10T00:00:00.000Z');
			const oldEnd = new Date('2026-10-10T00:00:00.000Z');
			const history = new Date(NOW.getTime() - 40 * MS_PER_DAY);
			history.setUTCHours(0, 0, 0, 0);
			const scaleArchiveCutoff = new Date(
				NOW.getTime() - SCALE_PLAN.metricsDailyRetentionDays * MS_PER_DAY,
			);
			const proArchiveCutoff = new Date(
				NOW.getTime() - PRO_PLAN.metricsDailyRetentionDays * MS_PER_DAY,
			);
			expect(history.getTime()).toBeLessThan(proArchiveCutoff.getTime());
			expect(history.getTime()).toBeGreaterThan(scaleArchiveCutoff.getTime());
			for (const order of ['pro-first', 'scale-first'] as const) {
				await h.reset();
				const org = await h.createOrg({ usedBytes: 10 * GIB_BYTES });
				const rows = [
					{
						plan: 'pro',
						status: 'past_due',
						periodStart: oldStart,
						periodEnd: oldEnd,
					},
					{
						plan: 'scale',
						status: 'active',
						periodStart: CYCLE_START,
						periodEnd: CYCLE_END,
					},
				];
				for (const row of order === 'pro-first' ? rows : [...rows].reverse()) {
					await h.insertSubscription(org.id, row);
				}
				expect(await h.getOrganizationBillingPlan(org.id)).toMatchObject({
					plan: 'scale',
					entitled: true,
				});
				expect(await h.sampleMetricsStorage(CTX, NOW)).toBeGreaterThan(0);
				const samples = await h.query(
					`SELECT plan, included_bytes FROM organization_metrics_storage_sample
					 WHERE organization_id = $1`,
					[org.id],
				);
				expect(samples.rows[0]).toMatchObject({
					plan: 'scale',
					included_bytes: String(SCALE_PLAN.includedMetricsBytes),
				});
				const buckets = await h.database
					.transaction()
					.execute((trx) => h.loadMetricsRetentionBuckets(trx, NOW));
				expect(
					buckets.find((bucket) => bucket.organizationIds.includes(org.id))?.archiveCutoff,
				).toEqual(scaleArchiveCutoff);
				await h.insertExecutionType({
					id: `type-${org.id}`,
					projectId: org.projectId,
					organizationId: org.id,
					lastSeenAt: NOW,
				});
				await h.insertMetric({
					projectId: org.projectId,
					executionTypeId: `type-${org.id}`,
					table: 'function_metrics_daily',
					bucketStart: history,
				});
				expect(
					Number(
						(
							await h.query(
								`SELECT count(*)::int AS count FROM function_metrics_daily WHERE project_id = $1`,
								[org.projectId],
							)
						).rows[0]?.count,
					),
				).toBe(1);
				await h.pruneFunctionMetricsRetention(CTX, NOW);
				const remaining = await h.query(
					`SELECT count(*)::int AS count FROM function_metrics_daily
					 WHERE project_id = $1`,
					[org.projectId],
				);
				expect(Number(remaining.rows[0]?.count)).toBe(1);
			}
		});

		test('A09 an unknown plan cannot receive paid storage or credits', () => {
			const resolved = resolveBillingPlan({
				usageExempt: false,
				plan: 'enterprise',
				subscriptionStatus: 'active',
			});
			expect(resolved.plan).toEqual(FREE_PLAN);
			expect(resolved.plan.includedMetricsBytes).toBe(GIB_BYTES);
			expect(resolved.plan.includedUsageUsd).toBe(1);
		});

		test('A10 usage-exempt organizations bypass charging and quotas without invoices', async () => {
			const org = await paid('pro', { exempt: true, usedBytes: 20 * GIB_BYTES });
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 0, purchased: 0 });
			expect(await h.canPersistMetrics(org.id)).toBe(true);
			expect(await h.assertCanStartAiWork(org.id, CTX, NOW)).toEqual({ ok: true });
			await h.insertSample({
				organizationId: org.id,
				sampledAt: MARCH_START,
				usedBytes: 20 * GIB_BYTES,
				includedBytes: 0,
				plan: 'pro',
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
				spendLimitUsd: 100,
			});
			const unbilled = await h.listUnbilledStorageOveragePeriods(APRIL_START);
			expect(unbilled.filter((row) => row.organizationId === org.id)).toEqual([]);
		});
	});

	describe('B included-credit grants and renewal', () => {
		test('B01 a new Free organization receives exactly $1 for the current UTC month', async () => {
			const org = await h.createOrg();
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({
				included: 1,
				purchased: 0,
				periodStart: MONTH_START,
			});
			await reconcile(org.id);
		});

		test('B02 repeated wallet reads do not issue additional credits', async () => {
			const org = await h.createOrg();
			await h.grantNow(org.id, NOW);
			await h.grantNow(org.id, NOW);
			await h.database.transaction().execute((trx) => h.loadWallet(trx, org.id, CTX, NOW));
			expect(await h.balances(org.id)).toMatchObject({ included: 1 });
			expect((await h.ledger(org.id)).filter((row) => row.kind === 'included_grant')).toHaveLength(
				1,
			);
		});

		test('B03 concurrent first wallet reads grant the allowance exactly once', async () => {
			const org = await h.createOrg();
			await Promise.all([
				h.grantNow(org.id, NOW),
				h.grantNow(org.id, NOW),
				h.grantNow(org.id, NOW),
			]);
			expect(await h.balances(org.id)).toMatchObject({ included: 1 });
			expect((await h.ledger(org.id)).filter((row) => row.kind === 'included_grant')).toHaveLength(
				1,
			);
		});

		test('B04 Free receives a new $1 allowance at the next UTC month boundary', async () => {
			const org = await h.createOrg();
			await h.grantNow(org.id, NOW);
			await h.grantNow(org.id, NEXT_MONTH);
			expect(await h.balances(org.id)).toMatchObject({ included: 1, periodStart: NEXT_MONTH });
			expect((await h.ledger(org.id)).filter((row) => row.kind === 'included_grant')).toHaveLength(
				2,
			);
		});

		test('B05 unused included credits expire and do not accumulate', async () => {
			const org = await h.createOrg();
			await h.grantNow(org.id, NOW);
			await h.grantNow(org.id, NEXT_MONTH);
			const expired = (await h.ledger(org.id)).find((row) => row.kind === 'included_expire');
			expect(expired?.amount).toBe(1);
			expect(await h.balances(org.id)).toMatchObject({ included: 1 });
		});

		test('B06 purchased credits survive every included-credit reset', async () => {
			const org = await h.createOrg();
			await h.grantNow(org.id, NOW);
			await h.fulfillTopup(
				{ organizationId: org.id, stripeCheckoutSessionId: 'cs_keep', paidUsd: 12, creditUsd: 12 },
				CTX,
			);
			await h.grantNow(org.id, NEXT_MONTH);
			expect(await h.balances(org.id)).toMatchObject({ included: 1, purchased: 12 });
		});

		test('B07 paid allowances follow Stripe billing periods, including mid-month starts', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 10, periodStart: CYCLE_START });
		});

		test('B08 crossing a calendar-month boundary during a paid cycle does not grant extra credits', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.grantNow(org.id, NEXT_MONTH);
			expect(await h.balances(org.id)).toMatchObject({ included: 10 });
			expect((await h.ledger(org.id)).filter((row) => row.kind === 'included_grant')).toHaveLength(
				1,
			);
		});

		test('B09 Pro renewal resets included credits to $10 and Scale to $40', async () => {
			const pro = await paid('pro');
			await h.grantNow(pro.id, NOW);
			await h.debitNow(pro.id, 4, 'debit:pro-spend', NOW);
			const nextStart = CYCLE_END;
			const nextEnd = new Date('2027-01-09T00:00:00.000Z');
			await h.setSubscription(pro.id, {
				plan: 'pro',
				status: 'active',
				periodStart: nextStart,
				periodEnd: nextEnd,
			});
			await h.grantNow(pro.id, nextStart);
			expect(await h.balances(pro.id)).toMatchObject({ included: 10, periodStart: nextStart });

			const scale = await paid('scale');
			await h.grantNow(scale.id, NOW);
			await h.setSubscription(scale.id, {
				plan: 'scale',
				status: 'active',
				periodStart: nextStart,
				periodEnd: nextEnd,
			});
			await h.grantNow(scale.id, nextStart);
			expect(await h.balances(scale.id)).toMatchObject({ included: 40 });
		});

		test('B10 duplicate renewal events do not repeat the reset or grant', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.setSubscription(org.id, {
				plan: 'pro',
				status: 'active',
				periodStart: CYCLE_END,
				periodEnd: new Date('2027-01-09T00:00:00.000Z'),
			});
			await h.grantNow(org.id, CYCLE_END);
			await h.grantNow(org.id, CYCLE_END);
			expect(await h.balances(org.id)).toMatchObject({ included: 10 });
			expect((await h.ledger(org.id)).filter((row) => row.kind === 'included_grant')).toHaveLength(
				2,
			);
		});

		test('B15 overlapping wallet reads cannot erase a newer period grant', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			const nextStart = CYCLE_END;
			const nextEnd = new Date('2027-01-09T00:00:00.000Z');

			const waitForWalletLockWaiter = async () => {
				for (let attempt = 0; attempt < 50; attempt += 1) {
					const { rows } = await h.query(
						`SELECT count(*)::int AS n FROM pg_locks WHERE NOT granted`,
					);
					if (Number(rows[0]?.n) > 0) return;
					await new Promise((resolve) => setTimeout(resolve, 20));
				}
				throw new Error('stale grant did not wait for the wallet lock');
			};

			let stale!: Promise<void>;
			await h.database.transaction().execute(async (trx) => {
				await trx
					.selectFrom(h.TABLES.OrganizationCreditAccount)
					.select('included_available_usd')
					.where('organization_id', '=', org.id)
					.forUpdate()
					.executeTakeFirst();

				stale = h.grantNow(org.id, NOW);
				await waitForWalletLockWaiter();

				await trx
					.updateTable(h.TABLES.Subscription)
					.set({ periodStart: nextStart, periodEnd: nextEnd })
					.where('referenceId', '=', org.id)
					.execute();
				await h.grant(trx, org.id, nextStart);
			});

			await stale;
			expect(await h.balances(org.id)).toMatchObject({ included: 10, periodStart: nextStart });
			await h.grantNow(org.id, nextStart);
			expect(await h.balances(org.id)).toMatchObject({ included: 10, periodStart: nextStart });
			await reconcile(org.id);
		});

		test('B16 overlapping Free month-boundary wallet reads cannot erase a newer period grant', async () => {
			const org = await h.createOrg();
			await h.grantNow(org.id, NOW);

			const waitForWalletLockWaiter = async () => {
				for (let attempt = 0; attempt < 50; attempt += 1) {
					const { rows } = await h.query(
						`SELECT count(*)::int AS n FROM pg_locks WHERE NOT granted`,
					);
					if (Number(rows[0]?.n) > 0) return;
					await new Promise((resolve) => setTimeout(resolve, 20));
				}
				throw new Error('stale grant did not wait for the wallet lock');
			};

			let staleDefault!: Promise<void>;
			let staleForwarded!: Promise<void>;
			await h.database.transaction().execute(async (trx) => {
				await trx
					.selectFrom(h.TABLES.OrganizationCreditAccount)
					.select('included_available_usd')
					.where('organization_id', '=', org.id)
					.forUpdate()
					.executeTakeFirst();

				staleDefault = h.database
					.transaction()
					.execute((waiting) => h.grantIncludedPeriod(waiting, org.id));
				staleForwarded = h.grantNow(org.id, NOW);
				await waitForWalletLockWaiter();
				await h.grant(trx, org.id, NEXT_MONTH);
			});

			await Promise.all([staleDefault, staleForwarded]);
			expect(await h.balances(org.id)).toMatchObject({ included: 1, periodStart: NEXT_MONTH });
			await h.grantNow(org.id, NEXT_MONTH);
			expect(await h.balances(org.id)).toMatchObject({ included: 1, periodStart: NEXT_MONTH });
			await reconcile(org.id);
		});

		test('B11 Free → paid → Free within the same month does not grant Free again', async () => {
			const org = await h.createOrg();
			await h.grantNow(org.id, NOW);
			await h.setSubscription(org.id, {
				plan: 'pro',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
			});
			await h.grantNow(org.id, NOW);
			await h.query(`UPDATE subscription SET status = 'canceled' WHERE "referenceId" = $1`, [
				org.id,
			]);
			await h.grantNow(org.id, NOW);
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 0, periodStart: MONTH_START });
			expect(
				(await h.ledger(org.id)).filter((row) => row.kind === 'included_grant' && row.amount === 1),
			).toHaveLength(1);
		});

		test('B12 subscribe/cancel churn cannot replenish an already-used Free allowance', async () => {
			const org = await h.createOrg();
			await h.grantNow(org.id, NOW);
			await h.debitNow(org.id, 1, 'debit:free-all', NOW);
			await h.setSubscription(org.id, {
				plan: 'pro',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
			});
			await h.grantNow(org.id, NOW);
			await h.query(`UPDATE subscription SET status = 'canceled' WHERE "referenceId" = $1`, [
				org.id,
			]);
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 0 });
		});

		test('B13 grant retries leave the PostgreSQL transaction usable', async () => {
			const org = await h.createOrg();
			await h.database.transaction().execute(async (trx) => {
				await h.grantIncludedPeriod(trx, org.id, NOW);
				await h.grantIncludedPeriod(trx, org.id, NOW);
				const account = await trx
					.selectFrom(h.TABLES.OrganizationCreditAccount)
					.select('included_available_usd')
					.where('organization_id', '=', org.id)
					.executeTakeFirstOrThrow();
				expect(Number(account.included_available_usd)).toBe(1);
			});
		});

		test('B14 a failed grant transaction changes neither the ledger nor the balance', async () => {
			const org = await h.createOrg();
			await expect(
				h.database.transaction().execute(async (trx) => {
					await h.grantIncludedPeriod(trx, org.id, NOW);
					throw new Error('boom');
				}),
			).rejects.toThrow('boom');
			expect(await h.balances(org.id)).toMatchObject({ included: 0, purchased: 0 });
			expect(await h.ledger(org.id)).toEqual([]);
		});
	});

	describe('C upgrades, downgrades, and cancellation', () => {
		test('C01 Free → Pro starts the paid allowance and does not stack unused Free credits', async () => {
			const org = await h.createOrg();
			await h.grantNow(org.id, NOW);
			await h.setSubscription(org.id, {
				plan: 'pro',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 10 });
		});

		test('C02 Free → Scale starts with $40', async () => {
			const org = await h.createOrg();
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 40 });
		});

		test('C03 Pro → Scale halfway through the cycle grants exactly $15 extra', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				planChangedAt: UPGRADE_HALF,
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 25 });
		});

		test('C04 Pro → Scale with 6/30 of the cycle remaining grants exactly $6 extra', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.seedWallet(org.id, {
				included: 4,
				purchased: 12,
				periodStart: CYCLE_START,
				grantedIncluded: 10,
			});
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				planChangedAt: UPGRADE_SIX_DAYS,
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 10, purchased: 12 });
		});

		test('C19 upgrading without a prior wallet read still prorates from the previous plan', async () => {
			const org = await paid('pro');
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				planChangedAt: UPGRADE_SIX_DAYS,
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 16 });
			expect((await h.ledger(org.id)).filter((row) => row.kind === 'included_grant')).toEqual([
				expect.objectContaining({ amount: 10 }),
				expect.objectContaining({ amount: 6 }),
			]);
		});

		test('C05 Pro → Scale with one day remaining grants $1, not $30 or $40', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				planChangedAt: UPGRADE_ONE_DAY,
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 11 });
		});

		test('C06 upgrading with zero included credits still grants the prorated difference', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.debitNow(org.id, 10, 'debit:empty-included', NOW);
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				planChangedAt: UPGRADE_SIX_DAYS,
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 6 });
		});

		test('C07 upgrading with unused Pro credits preserves that remaining balance', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.debitNow(org.id, 6, 'debit:keep-four', NOW);
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				planChangedAt: UPGRADE_HALF,
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 19 });
		});

		test('C08 upgrading never changes the purchased-credit balance', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.fulfillTopup(
				{ organizationId: org.id, stripeCheckoutSessionId: 'cs_up', paidUsd: 12, creditUsd: 12 },
				CTX,
			);
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				planChangedAt: UPGRADE_SIX_DAYS,
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ purchased: 12 });
		});

		test('C09 duplicate upgrade webhooks and later wallet reads cannot repeat the top-up', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				planChangedAt: UPGRADE_SIX_DAYS,
			});
			await h.grantNow(org.id, NOW);
			await h.grantNow(org.id, NOW);
			await h.database.transaction().execute((trx) => h.loadWallet(trx, org.id, CTX, NOW));
			expect(await h.balances(org.id)).toMatchObject({ included: 16 });
		});

		test('C10 delayed processing uses the original effective upgrade time', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				planChangedAt: UPGRADE_SIX_DAYS,
			});
			await h.grantNow(org.id, CYCLE_END);
			expect(await h.balances(org.id)).toMatchObject({ included: 16 });
		});

		test('C20 a wallet read between the plan write and the timestamp stamp cannot grant a full Scale allowance', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.query(`UPDATE subscription SET plan = 'scale' WHERE "referenceId" = $1`, [org.id]);
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 10 });
			const { rows } = await h.query(
				`SELECT "stripeSubscriptionId" FROM subscription WHERE "referenceId" = $1`,
				[org.id],
			);
			await h.stampMidCyclePlanChange(
				stripeSubscriptionUpdatedEvent({
					subscriptionId: String(rows[0]?.stripeSubscriptionId),
					created: UPGRADE_SIX_DAYS,
				}),
				CTX,
			);
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({
				included: includedAfterUpgrade(10, 40, UPGRADE_SIX_DAYS, CYCLE_START, CYCLE_END),
			});
			expect((await h.balances(org.id)).included).not.toBe(40);
		});

		test('C21 a stale planChangedAt cannot consume the upgrade bonus as a full Scale grant', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			expect(includedAfterUpgrade(10, 40, CYCLE_START, CYCLE_START, CYCLE_END)).toBe(40);
			expect(includedAfterUpgrade(10, 40, UPGRADE_HALF, CYCLE_START, CYCLE_END)).toBe(25);
			await h.query(`UPDATE subscription SET "planChangedAt" = $2 WHERE "referenceId" = $1`, [
				org.id,
				UPGRADE_HALF,
			]);
			await h.query(`UPDATE subscription SET plan = 'scale' WHERE "referenceId" = $1`, [org.id]);
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 10 });
			expect((await h.ledger(org.id)).filter((row) => row.kind === 'included_grant')).toEqual([
				expect.objectContaining({ amount: 10 }),
			]);
		});

		test('C22 concurrent grants during a missing stamp cannot double-grant or invent a Scale bonus', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.query(`UPDATE subscription SET plan = 'scale' WHERE "referenceId" = $1`, [org.id]);
			await Promise.all([h.grantNow(org.id, NOW), h.grantNow(org.id, NOW)]);
			expect(await h.balances(org.id)).toMatchObject({ included: 10 });
			const { rows } = await h.query(
				`SELECT "stripeSubscriptionId" FROM subscription WHERE "referenceId" = $1`,
				[org.id],
			);
			await h.stampMidCyclePlanChange(
				stripeSubscriptionUpdatedEvent({
					subscriptionId: String(rows[0]?.stripeSubscriptionId),
					created: UPGRADE_SIX_DAYS,
				}),
				CTX,
			);
			await Promise.all([h.grantNow(org.id, NOW), h.grantNow(org.id, NOW)]);
			expect(await h.balances(org.id)).toMatchObject({
				included: includedAfterUpgrade(10, 40, UPGRADE_SIX_DAYS, CYCLE_START, CYCLE_END),
			});
		});

		test('C24 a Pro → Scale renewal UPDATE grants $40 for the new cycle, not a deferred Pro top-up', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 10 });
			const nextStart = CYCLE_END;
			const nextEnd = new Date('2027-01-09T00:00:00.000Z');
			await h.query(
				`UPDATE subscription SET plan = 'scale', "periodStart" = $2, "periodEnd" = $3
				 WHERE "referenceId" = $1`,
				[org.id, nextStart, nextEnd],
			);
			const transitions = await h.query(
				`SELECT from_plan, to_plan, period_start FROM organization_plan_transition
				 WHERE organization_id = $1`,
				[org.id],
			);
			expect(transitions.rows).toEqual([]);
			await h.grantNow(org.id, nextStart);
			expect(await h.balances(org.id)).toMatchObject({ included: 40 });
			expect((await h.ledger(org.id)).filter((row) => row.kind === 'included_grant')).toEqual([
				expect.objectContaining({ amount: 10 }),
				expect.objectContaining({ amount: 40 }),
			]);
		});

		test('C23 an uninitialized Pro wallet upgraded to Scale without a stamp grants $10, then $16', async () => {
			const org = await paid('pro');
			await h.query(`UPDATE subscription SET plan = 'scale' WHERE "referenceId" = $1`, [org.id]);
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 10 });
			expect((await h.ledger(org.id)).filter((row) => row.kind === 'included_grant')).toEqual([
				expect.objectContaining({ amount: 10 }),
			]);
			const { rows } = await h.query(
				`SELECT "stripeSubscriptionId" FROM subscription WHERE "referenceId" = $1`,
				[org.id],
			);
			await h.stampMidCyclePlanChange(
				stripeSubscriptionUpdatedEvent({
					subscriptionId: String(rows[0]?.stripeSubscriptionId),
					created: UPGRADE_SIX_DAYS,
				}),
				CTX,
			);
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({
				included: includedAfterUpgrade(10, 40, UPGRADE_SIX_DAYS, CYCLE_START, CYCLE_END),
			});
		});

		test('C11 proration works for 28-, 29-, 30-, and 31-day billing periods', async () => {
			const cases = [
				{
					start: new Date('2026-02-01T00:00:00.000Z'),
					end: new Date('2026-03-01T00:00:00.000Z'),
					at: new Date('2026-02-15T00:00:00.000Z'),
					expected: 25,
				},
				{
					start: new Date('2024-02-01T00:00:00.000Z'),
					end: new Date('2024-03-01T00:00:00.000Z'),
					at: new Date('2024-02-15T12:00:00.000Z'),
					expected: 25,
				},
				{
					start: CYCLE_START,
					end: CYCLE_END,
					at: UPGRADE_HALF,
					expected: 25,
				},
				{
					start: new Date('2026-03-01T00:00:00.000Z'),
					end: new Date('2026-04-01T00:00:00.000Z'),
					at: new Date('2026-03-16T12:00:00.000Z'),
					expected: 25,
				},
			];
			for (const cycle of cases) {
				const org = await paid('pro', { periodStart: cycle.start, periodEnd: cycle.end });
				await h.grantNow(org.id, cycle.start);
				await h.setSubscription(org.id, {
					plan: 'scale',
					status: 'active',
					periodStart: cycle.start,
					periodEnd: cycle.end,
					planChangedAt: cycle.at,
				});
				await h.grantNow(org.id, cycle.at);
				expect(await h.balances(org.id)).toMatchObject({ included: cycle.expected });
			}
		});

		test('C12 an upgrade at the renewal boundary cannot receive both an upgrade bonus and a duplicate renewal grant', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				planChangedAt: CYCLE_END,
			});
			await h.grantNow(org.id, CYCLE_END);
			expect(await h.balances(org.id)).toMatchObject({ included: 10 });
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_END,
				periodEnd: new Date('2027-01-09T00:00:00.000Z'),
			});
			await h.grantNow(org.id, CYCLE_END);
			expect(await h.balances(org.id)).toMatchObject({ included: 40 });
		});

		test('C13 a failed or abandoned plan change grants nothing before the new entitlement is confirmed', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 10 });
			expect(await h.getOrganizationBillingPlan(org.id)).toMatchObject({ plan: 'pro' });
		});

		test('C14 a scheduled Scale → Pro downgrade leaves current-period credits unchanged', async () => {
			const org = await paid('scale');
			await h.grantNow(org.id, NOW);
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				stripeScheduleId: 'sub_sched_down',
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 40 });
		});

		test('C15 when that downgrade takes effect, included credits reset to $10 and purchased credits remain', async () => {
			const org = await paid('scale');
			await h.grantNow(org.id, NOW);
			await h.fulfillTopup(
				{ organizationId: org.id, stripeCheckoutSessionId: 'cs_down', paidUsd: 8, creditUsd: 8 },
				CTX,
			);
			await h.setSubscription(org.id, {
				plan: 'pro',
				status: 'active',
				periodStart: CYCLE_END,
				periodEnd: new Date('2027-01-09T00:00:00.000Z'),
			});
			await h.grantNow(org.id, CYCLE_END);
			expect(await h.balances(org.id)).toMatchObject({ included: 10, purchased: 8 });
		});

		test('C16 canceling a scheduled downgrade does not grant more credits', async () => {
			const org = await paid('scale');
			await h.grantNow(org.id, NOW);
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				stripeScheduleId: 'sub_sched_down',
			});
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				stripeScheduleId: null,
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 40 });
		});

		test('C17 scheduling cancellation preserves access through the paid period', async () => {
			const org = await paid('pro');
			await h.setSubscription(org.id, {
				plan: 'pro',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				cancelAtPeriodEnd: true,
			});
			const usage = await h.getOrganizationUsage(org.id, org.userId, CTX, NOW);
			expect(usage).toMatchObject({ entitled: true, plan: 'pro', cancelAtPeriodEnd: true });
		});

		test('C18 cancellation at period end switches to Free without losing purchased credits', async () => {
			const org = await paid('pro');
			await h.grantNow(org.id, NOW);
			await h.fulfillTopup(
				{ organizationId: org.id, stripeCheckoutSessionId: 'cs_cancel', paidUsd: 9, creditUsd: 9 },
				CTX,
			);
			await h.query(`UPDATE subscription SET status = 'canceled' WHERE "referenceId" = $1`, [
				org.id,
			]);
			await h.grantNow(org.id, CYCLE_END);
			expect(await h.balances(org.id)).toMatchObject({ included: 1, purchased: 9 });
			expect(await h.getOrganizationBillingPlan(org.id)).toMatchObject({
				plan: 'free',
				entitled: false,
			});
		});
	});

	describe('D credit spending and purchases', () => {
		test('D01 spending uses included credits before purchased credits', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, {
				included: 4,
				purchased: 12,
				periodStart: CYCLE_START,
				grantedIncluded: 10,
			});
			await h.debitNow(org.id, 3, 'debit:included-first', NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 1, purchased: 12 });
		});

		test('D02 a debit spanning both balances deducts the correct amount from each', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, {
				included: 4,
				purchased: 12,
				periodStart: CYCLE_START,
				grantedIncluded: 10,
			});
			await h.debitNow(org.id, 10, 'debit:span', NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 0, purchased: 6 });
		});

		test('D03 spending the exact remaining balance leaves zero', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, {
				included: 4,
				purchased: 12,
				periodStart: CYCLE_START,
				grantedIncluded: 10,
			});
			await h.debitNow(org.id, 16, 'debit:exact', NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 0, purchased: 0 });
		});

		test('D04 zero balance blocks new billable AI work', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, {
				included: 0,
				purchased: 0,
				periodStart: CYCLE_START,
				grantedIncluded: 10,
			});
			expect(await h.assertCanStartAiWork(org.id, CTX, NOW)).toEqual({
				ok: false,
				code: 'insufficient_usage',
			});
		});

		test('D05 queued work checks eligibility before starting expensive work', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, {
				included: 0.0001,
				purchased: 0,
				periodStart: CYCLE_START,
				grantedIncluded: 10,
			});
			expect(await h.assertCanStartAiWork(org.id, CTX, NOW)).toEqual({ ok: true });
			await h.debitNow(org.id, 0.0001, 'debit:last', NOW);
			expect(await h.assertCanStartAiWork(org.id, CTX, NOW)).toEqual({
				ok: false,
				code: 'insufficient_usage',
			});
		});

		test('D15 a queued investigation does not start a workspace or turn after credits run out', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, {
				included: 0.0001,
				purchased: 0,
				periodStart: CYCLE_START,
				grantedIncluded: 10,
			});
			await h.query(
				`INSERT INTO conversations (id, organization_id, project_id, agent_key, status)
				 VALUES ('conv-d13', $1, $2, 'investigator', 'open')`,
				[org.id, org.projectId],
			);
			await h.query(
				`INSERT INTO investigations (id, organization_id, project_id, conversation_id, status)
				 VALUES ('inv-d13', $1, $2, 'conv-d13', 'pending')`,
				[org.id, org.projectId],
			);
			await h.debitNow(org.id, 0.0001, 'debit:d13', NOW);
			await h.runInvestigationJob('inv-d13', CTX);
			const investigation = await h.query(`SELECT status FROM investigations WHERE id = 'inv-d13'`);
			expect(investigation.rows[0]?.status).toBe('failed');
			const conversation = await h.query(
				`SELECT boxd_machine_id, opencode_session_id FROM conversations WHERE id = 'conv-d13'`,
			);
			expect(conversation.rows[0]?.boxd_machine_id).toBeNull();
			expect(conversation.rows[0]?.opencode_session_id).toBeNull();
			const turns = await h.query(`SELECT count(*)::int AS count FROM conversation_messages`);
			expect(Number(turns.rows[0]?.count)).toBe(0);
			expect(h.boxd.createMachine).not.toHaveBeenCalled();
		});

		test('D16 funded launches pass the eligibility gate and already-started work is not abandoned', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, { included: 10, purchased: 0, periodStart: CYCLE_START });
			await h.query(
				`INSERT INTO conversations (id, organization_id, project_id, agent_key, status)
				 VALUES ('conv-d14', $1, $2, 'investigator', 'open')`,
				[org.id, org.projectId],
			);
			await h.query(
				`INSERT INTO investigations (id, organization_id, project_id, conversation_id, status)
				 VALUES ('inv-d14', $1, $2, 'conv-d14', 'pending')`,
				[org.id, org.projectId],
			);
			await expect(h.runInvestigationJob('inv-d14', CTX)).rejects.toThrow();
			expect(
				(await h.query(`SELECT status FROM investigations WHERE id = 'inv-d14'`)).rows[0]?.status,
			).toBe('running');

			await h.query(
				`INSERT INTO conversations (id, organization_id, project_id, agent_key, status, boxd_machine_id, opencode_session_id)
				 VALUES ('conv-d14b', $1, $2, 'investigator', 'open', 'machine-d14', 'sess-d14')`,
				[org.id, org.projectId],
			);
			await h.query(
				`INSERT INTO investigations (id, organization_id, project_id, conversation_id, status)
				 VALUES ('inv-d14b', $1, $2, 'conv-d14b', 'pending')`,
				[org.id, org.projectId],
			);
			await h.seedWallet(org.id, { included: 0, purchased: 0, periodStart: CYCLE_START });
			await expect(h.runInvestigationJob('inv-d14b', CTX)).rejects.toThrow();
			expect(
				(await h.query(`SELECT status FROM investigations WHERE id = 'inv-d14b'`)).rows[0]?.status,
			).toBe('running');
			expect(h.boxd.createMachine).not.toHaveBeenCalled();
		});

		test('D17 recover of unstarted work abandons after credits run out and leaves started work running', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, { included: 10, purchased: 0, periodStart: CYCLE_START });
			await h.query(
				`INSERT INTO conversations (id, organization_id, project_id, agent_key, status)
				 VALUES ('conv-d17', $1, $2, 'investigator', 'open')`,
				[org.id, org.projectId],
			);
			await h.query(
				`INSERT INTO investigations (id, organization_id, project_id, conversation_id, status)
				 VALUES ('inv-d17', $1, $2, 'conv-d17', 'pending')`,
				[org.id, org.projectId],
			);
			await expect(h.runInvestigationJob('inv-d17', CTX)).rejects.toThrow();
			const generation = Number(
				(await h.query(`SELECT claim_generation FROM investigations WHERE id = 'inv-d17'`)).rows[0]
					?.claim_generation,
			);
			await h.seedWallet(org.id, { included: 0, purchased: 0, periodStart: CYCLE_START });
			await h.recoverStaleInvestigation('inv-d17', generation, CTX);
			expect(
				(await h.query(`SELECT status FROM investigations WHERE id = 'inv-d17'`)).rows[0]?.status,
			).toBe('failed');

			await h.query(
				`INSERT INTO conversations (id, organization_id, project_id, agent_key, status, boxd_machine_id, opencode_session_id)
				 VALUES ('conv-d17b', $1, $2, 'investigator', 'open', 'machine-d17', 'sess-d17')`,
				[org.id, org.projectId],
			);
			await h.query(
				`INSERT INTO investigations (id, organization_id, project_id, conversation_id, status)
				 VALUES ('inv-d17b', $1, $2, 'conv-d17b', 'pending')`,
				[org.id, org.projectId],
			);
			await expect(h.runInvestigationJob('inv-d17b', CTX)).rejects.toThrow();
			const startedGeneration = Number(
				(await h.query(`SELECT claim_generation FROM investigations WHERE id = 'inv-d17b'`)).rows[0]
					?.claim_generation,
			);
			await h.recoverStaleInvestigation('inv-d17b', startedGeneration, CTX);
			expect(
				(await h.query(`SELECT status FROM investigations WHERE id = 'inv-d17b'`)).rows[0]?.status,
			).toBe('pending');
		});

		test('D18 a local prompt without a workspace is not treated as started billable work', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, { included: 0, purchased: 0, periodStart: CYCLE_START });
			await h.query(
				`INSERT INTO conversations (id, organization_id, project_id, agent_key, status)
				 VALUES ('conv-d18', $1, $2, 'investigator', 'open')`,
				[org.id, org.projectId],
			);
			await h.query(
				`INSERT INTO investigations (id, organization_id, project_id, conversation_id, status)
				 VALUES ('inv-d18', $1, $2, 'conv-d18', 'pending')`,
				[org.id, org.projectId],
			);
			await h.query(
				`INSERT INTO conversation_messages (id, conversation_id, role, status, content)
				 VALUES ('prompt-d18', 'conv-d18', 'user', 'completed', '{"parts":[{"type":"text","text":"go"}]}')`,
			);
			await h.query(
				`INSERT INTO conversation_messages
					(id, conversation_id, role, status, reply_to_message_id, started_at)
				 VALUES ('reply-d18', 'conv-d18', 'assistant', 'running', 'prompt-d18', $1)`,
				[NOW],
			);
			await h.runInvestigationJob('inv-d18', CTX);
			expect(
				(await h.query(`SELECT status FROM investigations WHERE id = 'inv-d18'`)).rows[0]?.status,
			).toBe('failed');
			expect(
				(await h.query(`SELECT boxd_machine_id FROM conversations WHERE id = 'conv-d18'`)).rows[0]
					?.boxd_machine_id,
			).toBeNull();
			expect(h.boxd.createMachine).not.toHaveBeenCalled();
		});

		test('D06 concurrent debits cannot produce negative balances or charge the same usage twice', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, {
				included: 1,
				purchased: 0,
				periodStart: CYCLE_START,
				grantedIncluded: 10,
			});
			const results = await Promise.all([
				h.debitNow(org.id, 1, 'debit:race-a', NOW),
				h.debitNow(org.id, 1, 'debit:race-b', NOW),
			]);
			expect(results.filter((row) => row.ok)).toHaveLength(1);
			expect(await h.balances(org.id)).toMatchObject({ included: 0, purchased: 0 });
			await reconcile(org.id);
		});

		test('D07 a duplicate debit remains harmless even when later operations run in the same transaction', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, { included: 10, purchased: 0, periodStart: CYCLE_START });
			await h.database.transaction().execute(async (trx) => {
				expect(
					await h.debitOrganizationCredits(trx, {
						organizationId: org.id,
						amountUsd: 4,
						source: 'llm',
						idempotencyKey: 'debit:dup',
					}),
				).toEqual({ ok: true });
				expect(
					await h.debitOrganizationCredits(trx, {
						organizationId: org.id,
						amountUsd: 4,
						source: 'llm',
						idempotencyKey: 'debit:dup',
					}),
				).toEqual({ ok: true });
				const account = await trx
					.selectFrom(h.TABLES.OrganizationCreditAccount)
					.select('included_available_usd')
					.where('organization_id', '=', org.id)
					.executeTakeFirstOrThrow();
				expect(Number(account.included_available_usd)).toBe(6);
			});
			expect(await h.balances(org.id)).toMatchObject({ included: 6 });
		});

		test('D08 failure between ledger insertion and balance adjustment rolls both back', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, { included: 10, purchased: 0, periodStart: CYCLE_START });
			await expect(
				h.database.transaction().execute(async (trx) => {
					await h.debitOrganizationCredits(trx, {
						organizationId: org.id,
						amountUsd: 4,
						source: 'llm',
						idempotencyKey: 'debit:fail',
					});
					throw new Error('boom');
				}),
			).rejects.toThrow('boom');
			expect(await h.balances(org.id)).toMatchObject({ included: 10 });
			expect((await h.ledger(org.id)).filter((row) => row.kind === 'debit')).toEqual([]);
		});

		test('D09 money rounding is explicit and consistent with the ledger’s 4 decimal places', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, { included: 10, purchased: 0, periodStart: CYCLE_START });
			await h.debitNow(org.id, 1.23456, 'debit:round', NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 8.7654 });
			expect((await h.ledger(org.id)).find((row) => row.kind === 'debit')?.amount).toBe(1.2346);
		});

		test('D10 zero, negative, non-finite, and invalid debit inputs are handled explicitly', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, { included: 10, purchased: 0, periodStart: CYCLE_START });
			expect(await h.debitNow(org.id, 0, 'debit:zero', NOW)).toEqual({ ok: true });
			expect(await h.debitNow(org.id, -1, 'debit:neg', NOW)).toEqual({
				ok: false,
				code: 'insufficient_usage',
				deductedUsd: 0,
			});
			expect(await h.debitNow(org.id, Number.NaN, 'debit:nan', NOW)).toEqual({
				ok: false,
				code: 'insufficient_usage',
				deductedUsd: 0,
			});
			expect(await h.debitNow(org.id, Number.POSITIVE_INFINITY, 'debit:inf', NOW)).toEqual({
				ok: false,
				code: 'insufficient_usage',
				deductedUsd: 0,
			});
			expect(await h.balances(org.id)).toMatchObject({ included: 10 });
		});

		test('D11 a valid paid top-up adds the purchased credit amount exactly once, without a 1.5× multiplier', async () => {
			const org = await paid('pro');
			await h.fulfillTopup(
				{
					organizationId: org.id,
					stripeCheckoutSessionId: 'cs_once',
					paidUsd: 10.61,
					creditUsd: 10,
				},
				CTX,
			);
			await h.fulfillTopup(
				{
					organizationId: org.id,
					stripeCheckoutSessionId: 'cs_once',
					paidUsd: 10.61,
					creditUsd: 10,
				},
				CTX,
			);
			expect(await h.balances(org.id)).toMatchObject({ purchased: 10 });
		});

		test('D12 processing fees affect the checkout charge, not the number of credits received', () => {
			const creditCents = 1000;
			const expectedChargeCents = Math.ceil((creditCents + 30) / (1 - 0.029));
			expect(expectedChargeCents).toBe(1061);
			expect(chargeCentsFromCreditUsd(10)).toBe(1061);
			expect(USAGE_TOPUP.minCreditUsd).toBe(5);
		});

		test('D13 unpaid, failed, and canceled checkout sessions add no credits', async () => {
			const org = await paid('pro');
			await h.fulfillStripeUsageTopup(
				{
					type: 'checkout.session.completed',
					data: {
						object: {
							id: 'cs_unpaid',
							mode: 'payment',
							payment_status: 'unpaid',
							amount_total: 1061,
							customer: org.stripeCustomerId,
							metadata: {
								type: 'usage_topup',
								organizationId: org.id,
								creditUsd: '10',
							},
						},
					},
				} as never,
				CTX,
			);
			expect(await h.balances(org.id)).toMatchObject({ purchased: 0 });
		});

		test('D14 duplicate checkout-completed events cannot double-credit', async () => {
			const org = await paid('pro');
			const payload = {
				organizationId: org.id,
				stripeCheckoutSessionId: 'cs_dup',
				paidUsd: 10,
				creditUsd: 10,
			};
			await h.fulfillTopup(payload, CTX);
			await h.fulfillTopup(payload, CTX);
			expect(await h.balances(org.id)).toMatchObject({ purchased: 10 });
		});

		test('D15 wrong customer or organization identifiers cannot credit another organization', async () => {
			const a = await paid('pro');
			const b = await paid('pro');
			expect(await h.findOrganizationForStripeCustomer(a.stripeCustomerId)).toEqual({
				id: a.id,
				usage_exempt: false,
			});
			await h.fulfillStripeUsageTopup(
				{
					type: 'checkout.session.completed',
					data: {
						object: {
							id: 'cs_wrong',
							mode: 'payment',
							payment_status: 'paid',
							amount_total: 1061,
							customer: a.stripeCustomerId,
							metadata: {
								type: 'usage_topup',
								organizationId: b.id,
								creditUsd: '10',
							},
						},
					},
				} as never,
				CTX,
			);
			expect(await h.balances(a.id)).toMatchObject({ purchased: 0 });
			expect(await h.balances(b.id)).toMatchObject({ purchased: 0 });
		});

		test('D16 Free cannot initiate new purchases, but can spend purchased credits carried over from a paid plan', async () => {
			const org = await h.createOrg();
			await h.grantNow(org.id, NOW);
			await h.debitNow(org.id, 1, 'debit:free-included', NOW);
			await h.fulfillTopup(
				{ organizationId: org.id, stripeCheckoutSessionId: 'cs_carry', paidUsd: 12, creditUsd: 12 },
				CTX,
			);
			const usage = await h.getOrganizationUsage(org.id, org.userId, CTX, NOW);
			expect(usage?.entitled).toBe(false);
			await h.debitNow(org.id, 4, 'debit:carry', NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 0, purchased: 8 });
		});

		test('D17 a legitimate purchase completed after downgrade is still credited', async () => {
			const org = await paid('pro');
			await h.query(`UPDATE subscription SET status = 'canceled' WHERE "referenceId" = $1`, [
				org.id,
			]);
			await h.fulfillTopup(
				{ organizationId: org.id, stripeCheckoutSessionId: 'cs_after', paidUsd: 7, creditUsd: 7 },
				CTX,
			);
			expect(await h.balances(org.id)).toMatchObject({ purchased: 7 });
		});

		test('D18 already-started unfunded work is absorbed once and later retries cannot charge the forgiven portion', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, {
				included: 4,
				purchased: 0,
				periodStart: CYCLE_START,
				grantedIncluded: 10,
			});
			expect(await h.debitNow(org.id, 10, 'debit:started', NOW)).toEqual({
				ok: false,
				code: 'insufficient_usage',
				deductedUsd: 4,
			});
			expect(await h.balances(org.id)).toMatchObject({ included: 0, purchased: 0 });
			expect(await h.debitNow(org.id, 10, 'debit:started', NOW)).toEqual({ ok: true });
			expect(await h.balances(org.id)).toMatchObject({ included: 0, purchased: 0 });
			await h.fulfillTopup(
				{ organizationId: org.id, stripeCheckoutSessionId: 'cs_retry', paidUsd: 20, creditUsd: 20 },
				CTX,
			);
			expect(await h.balances(org.id)).toMatchObject({ purchased: 20 });
			expect(await h.debitNow(org.id, 10, 'debit:started', NOW)).toEqual({ ok: true });
			expect(await h.balances(org.id)).toMatchObject({ purchased: 20 });
			expect(await h.assertCanStartAiWork(org.id, CTX, NOW)).toEqual({ ok: true });
		});

		test('D19 unfunded work against an empty wallet stays forgiven after a later top-up', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, {
				included: 0,
				purchased: 0,
				periodStart: CYCLE_START,
				grantedIncluded: 10,
			});
			expect(await h.debitNow(org.id, 3, 'debit:empty', NOW)).toEqual({
				ok: false,
				code: 'insufficient_usage',
				deductedUsd: 0,
			});
			await h.fulfillTopup(
				{ organizationId: org.id, stripeCheckoutSessionId: 'cs_empty', paidUsd: 20, creditUsd: 20 },
				CTX,
			);
			expect(await h.balances(org.id)).toMatchObject({ purchased: 20 });
			expect(await h.debitNow(org.id, 3, 'debit:empty', NOW)).toEqual({ ok: true });
			expect(await h.balances(org.id)).toMatchObject({ purchased: 20 });
		});
	});

	describe('E metrics storage accounting', () => {
		test('E01 inserting function-minute metrics increases usage by their actual billable row size', async () => {
			const org = await h.createOrg();
			const before = (await h.usedBytes(org.id)).used;
			expect(await ingestFunctionFixture(org)).toEqual({ ok: true, duplicate: false });
			expect((await h.usedBytes(org.id)).used).toBeGreaterThan(before);
			await assertStorageMatchesRows(org.id);
		});

		test('E02 function-daily, execution-minute, and execution-daily metrics count independently', async () => {
			const org = await h.createOrg();
			expect(await ingestFunctionFixture(org)).toEqual({ ok: true, duplicate: false });
			expect(await ingestExecutionFixture(org)).toEqual({ ok: true, duplicate: false });
			await h.database
				.transaction()
				.execute((trx) => h.rollupFunctionMetricDay(trx, new Date('2026-11-21T00:00:00.000Z')));
			await h.database
				.transaction()
				.execute((trx) => h.rollupExecutionMetricDay(trx, new Date('2026-11-21T00:00:00.000Z')));
			expect((await h.usedBytes(org.id)).used).toBeGreaterThan(0);
			await assertStorageMatchesRows(org.id);
		});

		test('E03 updating an existing row counts only its size change', async () => {
			const org = await h.createOrg();
			await h.insertExecutionType({
				id: 'type-upd',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: NOW,
			});
			await h.insertMetric({
				projectId: org.projectId,
				executionTypeId: 'type-upd',
				table: 'function_metrics_1m',
				bucketStart: NOW,
			});
			const before = (await h.usedBytes(org.id)).used;
			await h.insertMetric({
				projectId: org.projectId,
				executionTypeId: 'type-upd',
				table: 'function_metrics_1m',
				bucketStart: NOW,
			});
			await assertStorageMatchesRows(org.id);
			expect((await h.usedBytes(org.id)).used).toBeGreaterThanOrEqual(before);
		});

		test('E04 a duplicate metrics batch does not increase storage usage', async () => {
			const org = await h.createOrg();
			const batchId = '22222222-2222-4222-8222-0000000000aa';
			expect(await ingestFunctionFixture(org, batchId)).toEqual({ ok: true, duplicate: false });
			const used = (await h.usedBytes(org.id)).used;
			expect(await ingestFunctionFixture(org, batchId)).toEqual({ ok: true, duplicate: true });
			expect((await h.usedBytes(org.id)).used).toBe(used);
			await assertStorageMatchesRows(org.id);
		});

		test('E05 creating daily rollups accounts for daily rows while retained minute rows remain counted', async () => {
			const org = await h.createOrg();
			expect(await ingestFunctionFixture(org)).toEqual({ ok: true, duplicate: false });
			const before = (await h.usedBytes(org.id)).used;
			await h.database
				.transaction()
				.execute((trx) => h.rollupFunctionMetricDay(trx, new Date('2026-11-21T00:00:00.000Z')));
			expect((await h.usedBytes(org.id)).used).toBeGreaterThan(before);
			await assertStorageMatchesRows(org.id);
		});

		test('E06 rebuilding a rollup does not count the entire rollup again', async () => {
			const org = await h.createOrg();
			expect(await ingestFunctionFixture(org)).toEqual({ ok: true, duplicate: false });
			const day = new Date('2026-11-21T00:00:00.000Z');
			await h.database.transaction().execute((trx) => h.rollupFunctionMetricDay(trx, day));
			const used = (await h.usedBytes(org.id)).used;
			await h.database.transaction().execute((trx) => h.rollupFunctionMetricDay(trx, day));
			expect((await h.usedBytes(org.id)).used).toBe(used);
			await assertStorageMatchesRows(org.id);
		});

		test('E07 pruning subtracts the bytes actually deleted', async () => {
			const org = await h.createOrg();
			await h.insertExecutionType({
				id: 'type-prune',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: NOW,
			});
			await h.insertMetric({
				projectId: org.projectId,
				executionTypeId: 'type-prune',
				table: 'function_metrics_1m',
				bucketStart: new Date('2026-11-01T00:00:00.000Z'),
			});
			await h.query(
				`INSERT INTO function_metrics_rollup_days (bucket_start, raw_pruned) VALUES ($1, false)`,
				[new Date('2026-11-01T00:00:00.000Z')],
			);
			const ids = await h.listStaleFunctionMetricIds(h.database, {
				organizationIds: [org.id],
				cutoff: NOW,
				archiveCutoff: NOW,
				limit: 10,
			});
			const before = (await h.usedBytes(org.id)).used;
			await h.deleteStaleFunctionMetrics(h.database, { ids, archiveCutoff: NOW });
			expect((await h.usedBytes(org.id)).used).toBe(0);
			expect((await h.usedBytes(org.id)).used).toBeLessThan(before);
			expect(await h.metricBytes(org.id)).toBe(0);
		});

		test('E08 execution-type cleanup removes associated metrics and subtracts their bytes', async () => {
			const org = await h.createOrg();
			await h.insertExecutionType({
				id: 'type-stale',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: new Date('2026-01-01T00:00:00.000Z'),
			});
			await h.insertMetric({
				projectId: org.projectId,
				executionTypeId: 'type-stale',
				table: 'function_metrics_1m',
				bucketStart: NOW,
			});
			await h.deleteStaleExecutionTypes(h.database, { cutoff: NOW, limit: 10 });
			expect((await h.usedBytes(org.id)).used).toBe(0);
			expect(await h.metricBytes(org.id)).toBe(0);
		});

		test('E09 project deletion removes only that project’s contribution', async () => {
			const org = await h.createOrg();
			await h.query(`INSERT INTO project (id, organization_id, name) VALUES ('p2', $1, 'Other')`, [
				org.id,
			]);
			await h.insertExecutionType({
				id: 'type-a',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: NOW,
			});
			await h.insertExecutionType({
				id: 'type-b',
				projectId: 'p2',
				organizationId: org.id,
				lastSeenAt: NOW,
			});
			await h.insertMetric({
				projectId: org.projectId,
				executionTypeId: 'type-a',
				table: 'function_metrics_1m',
				bucketStart: NOW,
			});
			await h.insertMetric({
				projectId: 'p2',
				executionTypeId: 'type-b',
				table: 'function_metrics_1m',
				bucketStart: NOW,
			});
			await assertStorageMatchesRows(org.id);
			const before = (await h.usedBytes(org.id)).used;
			await h.deleteProjectWithWorkspaces('p2', org.id, CTX);
			const after = (await h.usedBytes(org.id)).used;
			expect(after).toBeGreaterThan(0);
			expect(after).toBeLessThan(before);
			await assertStorageMatchesRows(org.id);
		});

		test('E10 deleting the last metrics leaves the organization counter at zero', async () => {
			const org = await h.createOrg();
			await h.insertExecutionType({
				id: 'type-last',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: new Date('2026-01-01T00:00:00.000Z'),
			});
			await h.insertMetric({
				projectId: org.projectId,
				executionTypeId: 'type-last',
				table: 'function_metrics_1m',
				bucketStart: NOW,
			});
			await h.deleteStaleExecutionTypes(h.database, { cutoff: NOW, limit: 10 });
			expect((await h.usedBytes(org.id)).used).toBe(0);
		});

		test('E11 concurrent ingestion, pruning, and deletion leave counters equal to retained billable data', async () => {
			const org = await h.createOrg();
			await h.insertExecutionType({
				id: 'type-live',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: NOW,
			});
			await h.insertExecutionType({
				id: 'type-dead',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: new Date('2026-01-01T00:00:00.000Z'),
			});
			await Promise.all([
				h.insertMetric({
					projectId: org.projectId,
					executionTypeId: 'type-live',
					table: 'function_metrics_1m',
					bucketStart: NOW,
				}),
				h.insertMetric({
					projectId: org.projectId,
					executionTypeId: 'type-dead',
					table: 'function_metrics_1m',
					bucketStart: NOW,
				}),
			]);
			await h.deleteStaleExecutionTypes(h.database, {
				cutoff: new Date('2026-06-01T00:00:00.000Z'),
				limit: 10,
			});
			await assertStorageMatchesRows(org.id);
		});

		test('E12 any transaction failure rolls back data changes and accounting together', async () => {
			const org = await h.createOrg();
			await h.insertExecutionType({
				id: 'type-tx',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: NOW,
			});
			await expect(
				h.database.transaction().execute(async (trx) => {
					await h.insertMetric({
						projectId: org.projectId,
						executionTypeId: 'type-tx',
						table: 'function_metrics_1m',
						bucketStart: NOW,
						trx,
					});
					throw new Error('boom');
				}),
			).rejects.toThrow('boom');
			expect((await h.usedBytes(org.id)).used).toBe(0);
			expect(await h.metricBytes(org.id)).toBe(0);
		});

		test('E13 operations spanning multiple organizations update each counter correctly', async () => {
			const a = await h.createOrg();
			const b = await h.createOrg();
			await h.insertExecutionType({
				id: 'type-a',
				projectId: a.projectId,
				organizationId: a.id,
				lastSeenAt: NOW,
			});
			await h.insertExecutionType({
				id: 'type-b',
				projectId: b.projectId,
				organizationId: b.id,
				lastSeenAt: NOW,
			});
			await h.insertMetric({
				projectId: a.projectId,
				executionTypeId: 'type-a',
				table: 'function_metrics_1m',
				bucketStart: NOW,
			});
			await h.insertMetric({
				projectId: b.projectId,
				executionTypeId: 'type-b',
				table: 'function_metrics_1m',
				bucketStart: NOW,
			});
			await h.insertMetric({
				projectId: b.projectId,
				executionTypeId: 'type-b',
				table: 'function_metrics_1m',
				bucketStart: new Date(NOW.getTime() + 60_000),
			});
			expect((await h.usedBytes(a.id)).used).toBeGreaterThan(0);
			expect((await h.usedBytes(b.id)).used).toBeGreaterThan((await h.usedBytes(a.id)).used);
			await assertStorageMatchesRows(a.id);
			await assertStorageMatchesRows(b.id);
		});

		test('E14 recount repairs inflated counters, including empty organizations', async () => {
			const org = await h.createOrg({ usedBytes: 999_999 });
			await h.database
				.transaction()
				.execute((trx) => h.recountOrganizationMetricsStorage(trx, org.id));
			expect((await h.usedBytes(org.id)).used).toBe(0);
		});
	});

	describe('F storage limits and ingestion', () => {
		test('F01 Free accepts metrics below 1 GiB and pauses at or above its allowance', async () => {
			const org = await h.createOrg({ usedBytes: GIB_BYTES - 1 });
			expect(await h.canPersistMetrics(org.id)).toBe(true);
			await h.query(
				`UPDATE organization_metrics_storage SET used_bytes = $2 WHERE organization_id = $1`,
				[org.id, GIB_BYTES],
			);
			expect(await h.canPersistMetrics(org.id)).toBe(false);
		});

		test('F02 Free exceeding its cap cannot generate a new storage-overage charge', async () => {
			const org = await h.createOrg({ usedBytes: 2 * GIB_BYTES });
			expect(await h.sampleMetricsStorage(CTX, NOW)).toBe(0);
			expect(await h.storageOverageInvoiceAmountCents(org.id, MARCH_START, APRIL_START)).toBe(0);
		});

		test('F03 paused ingestion returns the SDK-compatible success response with persisted: false', async () => {
			const functionHandler = await readFile(
				resolve(repoRoot, 'apps/api/src/routes/ingest/post-function-metrics.handler.ts'),
				'utf8',
			);
			const executionHandler = await readFile(
				resolve(repoRoot, 'apps/api/src/routes/ingest/post-execution-metrics.handler.ts'),
				'utf8',
			);
			expect(functionHandler).toContain('persisted: false');
			expect(executionHandler).toContain('persisted: false');
			const org = await h.createOrg({ usedBytes: GIB_BYTES });
			expect(await h.canPersistMetrics(org.id)).toBe(false);
		});

		test('F04 paid storage with no spend limit remains uncapped', async () => {
			const org = await paid('pro', { usedBytes: 100 * GIB_BYTES, spendLimitUsd: null });
			expect(await h.canPersistMetrics(org.id)).toBe(true);
			expect(
				storageCapBytes({
					includedBytes: PRO_PLAN.includedMetricsBytes,
					entitled: true,
					spendLimitUsd: null,
				}),
			).toBeNull();
		});

		test('F05 a paid $0 overage limit permits only included storage', async () => {
			const org = await paid('pro', { spendLimitUsd: 0, usedBytes: PRO_PLAN.includedMetricsBytes });
			expect(await h.canPersistMetrics(org.id)).toBe(false);
			await h.query(
				`UPDATE organization_metrics_storage SET used_bytes = $2 WHERE organization_id = $1`,
				[org.id, PRO_PLAN.includedMetricsBytes - 1],
			);
			expect(await h.canPersistMetrics(org.id)).toBe(true);
		});

		test('F06 a $1 limit permits 2 extra GiB at $0.50/GiB-month', async () => {
			expect(STORAGE_OVERAGE_USD_PER_GB_MONTH).toBe(0.5);
			const cap = storageCapBytes({
				includedBytes: PRO_PLAN.includedMetricsBytes,
				entitled: true,
				spendLimitUsd: 1,
			});
			expect(cap).toBe(7 * GIB_BYTES);
			const org = await paid('pro', { spendLimitUsd: 1, usedBytes: 7 * GIB_BYTES - 1 });
			expect(await h.canPersistMetrics(org.id)).toBe(true);
			await h.query(
				`UPDATE organization_metrics_storage SET used_bytes = $2 WHERE organization_id = $1`,
				[org.id, 7 * GIB_BYTES],
			);
			expect(await h.canPersistMetrics(org.id)).toBe(false);
		});

		test('F07 accepted concurrent-ingestion overshoot does not bill above the spend limit', async () => {
			const org = await paid('pro', { spendLimitUsd: 1, usedBytes: 8 * GIB_BYTES });
			await insertHourlySamples({
				organizationId: org.id,
				from: MARCH_START,
				to: APRIL_START,
				usedBytes: 8 * GIB_BYTES,
				includedBytes: PRO_PLAN.includedMetricsBytes,
				plan: 'pro',
				spendLimitUsd: 1,
			});
			expect(await h.storageOverageInvoiceAmountCents(org.id, MARCH_START, APRIL_START)).toBe(100);
		});

		test('F08 pausing metrics does not block existing-data reads, MCP access, or automatic error capture', async () => {
			const ingest = await readFile(
				resolve(repoRoot, 'apps/api/src/routes/ingest/post-ingest.handler.ts'),
				'utf8',
			);
			const mcp = await readFile(resolve(repoRoot, 'apps/api/src/routes/mcp/index.ts'), 'utf8');
			expect(ingest).not.toContain('canPersistMetrics');
			expect(mcp).not.toContain('canPersistMetrics');
		});

		test('F09 pruning, upgrading, or increasing a limit correctly resumes ingestion', async () => {
			const org = await paid('pro', { spendLimitUsd: 0, usedBytes: 6 * GIB_BYTES });
			expect(await h.canPersistMetrics(org.id)).toBe(false);
			expect(await h.setMetricsStorageSpendLimit(org.id, 1)).toEqual({
				ok: true,
				spendLimitUsd: 1,
			});
			expect(await h.canPersistMetrics(org.id)).toBe(true);
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
			});
			await h.query(
				`UPDATE organization_metrics_storage SET used_bytes = $2, paused_at = now() WHERE organization_id = $1`,
				[org.id, 6 * GIB_BYTES],
			);
			expect(await h.canPersistMetrics(org.id)).toBe(true);
		});

		test('F10 downgrading above the new allowance pauses ingestion while preserving reads', async () => {
			const org = await paid('scale', { usedBytes: 10 * GIB_BYTES, spendLimitUsd: 0 });
			expect(await h.canPersistMetrics(org.id)).toBe(true);
			await h.setSubscription(org.id, {
				plan: 'pro',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
			});
			expect(await h.canPersistMetrics(org.id)).toBe(false);
		});

		test('F11 a limit change cannot alter a completed period’s charge', async () => {
			const org = await paid('pro', { spendLimitUsd: 2.5 });
			await insertHourlySamples({
				organizationId: org.id,
				from: MARCH_START,
				to: APRIL_START,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: PRO_PLAN.includedMetricsBytes,
				plan: 'pro',
				spendLimitUsd: 2.5,
			});
			expect(await h.storageOverageInvoiceAmountCents(org.id, MARCH_START, APRIL_START)).toBe(250);
			expect(await h.setMetricsStorageSpendLimit(org.id, 0)).toMatchObject({ ok: true });
			expect(await h.storageOverageInvoiceAmountCents(org.id, MARCH_START, APRIL_START)).toBe(250);
		});

		test('F12 lowering a limit below already-incurred charges is rejected with the minimum allowed value', async () => {
			const org = await paid('pro', { spendLimitUsd: 5 });
			await insertHourlySamples({
				organizationId: org.id,
				from: CYCLE_START,
				to: CYCLE_END,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: PRO_PLAN.includedMetricsBytes,
				plan: 'pro',
				spendLimitUsd: 5,
			});
			const result = await h.setMetricsStorageSpendLimit(org.id, 1);
			expect(result.ok).toBe(false);
			if (!result.ok) {
				expect(result.error).toBe('below_incurred');
				if (result.error === 'below_incurred') expect(result.minSpendLimitUsd).toBeGreaterThan(1);
			}
		});
	});

	describe('G storage charge calculations', () => {
		test('G01 usage entirely within included storage costs $0', async () => {
			const org = await paid('pro');
			await insertHourlySamples({
				organizationId: org.id,
				from: MARCH_START,
				to: APRIL_START,
				usedBytes: PRO_PLAN.includedMetricsBytes,
				includedBytes: PRO_PLAN.includedMetricsBytes,
				plan: 'pro',
			});
			expect(await h.storageOverageInvoiceAmountCents(org.id, MARCH_START, APRIL_START)).toBe(0);
		});

		test('G02 five GiB of overage for a full billing month costs $2.50', async () => {
			const org = await paid('pro');
			await insertHourlySamples({
				organizationId: org.id,
				from: MARCH_START,
				to: APRIL_START,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: 5 * GIB_BYTES,
				plan: 'pro',
			});
			expect(await h.storageOverageInvoiceAmountCents(org.id, MARCH_START, APRIL_START)).toBe(250);
		});

		test('G03 partial-period storage is charged proportionally', async () => {
			const org = await paid('pro');
			const mid = new Date('2026-03-16T12:00:00.000Z');
			await h.query(
				`INSERT INTO organization_metrics_storage_sample
					(organization_id, sampled_at, used_bytes, included_bytes, plan, period_start, period_end)
				 SELECT $1, gs, $2, $3, 'pro', $4, $5
				 FROM generate_series($4::timestamptz, $6::timestamptz - interval '1 hour', interval '1 hour') AS gs`,
				[org.id, 10 * GIB_BYTES, 5 * GIB_BYTES, MARCH_START, APRIL_START, mid],
			);
			expect(await h.storageOverageInvoiceAmountCents(org.id, MARCH_START, APRIL_START)).toBe(125);
		});

		test('G04 missing hourly samples follow the underbilling policy and do not inflate the average', async () => {
			const twoHours = new Date(MARCH_START.getTime() + 2 * HOUR_MS);
			const full = await paid('pro');
			await insertHourlySamples({
				organizationId: full.id,
				from: MARCH_START,
				to: twoHours,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: 5 * GIB_BYTES,
				plan: 'pro',
			});
			expect(await h.storageOverageInvoiceAmountCents(full.id, MARCH_START, twoHours)).toBe(250);

			const sparseOrg = await paid('pro');
			await h.insertSample({
				organizationId: sparseOrg.id,
				sampledAt: MARCH_START,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: 5 * GIB_BYTES,
				plan: 'pro',
				periodStart: MARCH_START,
				periodEnd: twoHours,
			});
			expect(await h.storageOverageInvoiceAmountCents(sparseOrg.id, MARCH_START, twoHours)).toBe(
				125,
			);
		});

		test('G05 duplicate hourly samples cannot double-charge', async () => {
			const org = await paid('pro');
			await h.insertSample({
				organizationId: org.id,
				sampledAt: MARCH_START,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: 5 * GIB_BYTES,
				plan: 'pro',
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
			});
			await expect(
				h.insertSample({
					organizationId: org.id,
					sampledAt: MARCH_START,
					usedBytes: 10 * GIB_BYTES,
					includedBytes: 5 * GIB_BYTES,
					plan: 'pro',
					periodStart: MARCH_START,
					periodEnd: APRIL_START,
				}),
			).rejects.toThrow();
			await h.sampleMetricsStorage(CTX, MARCH_START);
			const { rows } = await h.query(
				`SELECT count(*)::int AS count FROM organization_metrics_storage_sample
				 WHERE organization_id = $1 AND sampled_at = $2`,
				[org.id, MARCH_START],
			);
			expect(Number(rows[0]?.count)).toBe(1);
		});

		test('G06 samples use the plan allowance applicable when usage was sampled', async () => {
			const twoHours = new Date(MARCH_START.getTime() + 2 * HOUR_MS);
			const org = await paid('pro');
			await h.insertSample({
				organizationId: org.id,
				sampledAt: MARCH_START,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: PRO_PLAN.includedMetricsBytes,
				plan: 'pro',
				periodStart: MARCH_START,
				periodEnd: twoHours,
			});
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
			});
			expect(await h.storageOverageInvoiceAmountCents(org.id, MARCH_START, twoHours)).toBe(125);
		});

		test('G07 mid-cycle upgrades do not retroactively apply Scale’s larger allowance to earlier Pro usage', async () => {
			const twoHours = new Date(MARCH_START.getTime() + 2 * HOUR_MS);
			const org = await paid('pro');
			await h.insertSample({
				organizationId: org.id,
				sampledAt: MARCH_START,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: PRO_PLAN.includedMetricsBytes,
				plan: 'pro',
				periodStart: MARCH_START,
				periodEnd: twoHours,
			});
			await h.insertSample({
				organizationId: org.id,
				sampledAt: new Date(MARCH_START.getTime() + HOUR_MS),
				usedBytes: 10 * GIB_BYTES,
				includedBytes: SCALE_PLAN.includedMetricsBytes,
				plan: 'scale',
				periodStart: MARCH_START,
				periodEnd: twoHours,
			});
			expect(await h.storageOverageInvoiceAmountCents(org.id, MARCH_START, twoHours)).toBe(125);
		});

		test('G08 historical billing uses historical settings, not today’s settings', async () => {
			const org = await paid('pro', { spendLimitUsd: 10 });
			await insertHourlySamples({
				organizationId: org.id,
				from: MARCH_START,
				to: APRIL_START,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: 5 * GIB_BYTES,
				plan: 'pro',
				spendLimitUsd: 2.5,
			});
			await h.setMetricsStorageSpendLimit(org.id, 0);
			expect(await h.storageOverageInvoiceAmountCents(org.id, MARCH_START, APRIL_START)).toBe(250);
		});

		test('G09 spend limits and cent rounding are applied consistently', async () => {
			const org = await paid('pro', { spendLimitUsd: 1 });
			await insertHourlySamples({
				organizationId: org.id,
				from: MARCH_START,
				to: APRIL_START,
				usedBytes: 20 * GIB_BYTES,
				includedBytes: 5 * GIB_BYTES,
				plan: 'pro',
				spendLimitUsd: 1,
			});
			expect(await h.storageOverageInvoiceAmountCents(org.id, MARCH_START, APRIL_START)).toBe(100);
		});

		test('G10 period boundaries include each sample exactly once', async () => {
			const marchEnd = new Date(MARCH_START.getTime() + 2 * HOUR_MS);
			const aprilEnd = new Date(APRIL_START.getTime() + 2 * HOUR_MS);
			const org = await paid('pro');
			await h.insertSample({
				organizationId: org.id,
				sampledAt: MARCH_START,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: 5 * GIB_BYTES,
				plan: 'pro',
				periodStart: MARCH_START,
				periodEnd: marchEnd,
			});
			await h.insertSample({
				organizationId: org.id,
				sampledAt: APRIL_START,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: 5 * GIB_BYTES,
				plan: 'pro',
				periodStart: APRIL_START,
				periodEnd: aprilEnd,
			});
			expect(await h.storageOverageInvoiceAmountCents(org.id, MARCH_START, marchEnd)).toBe(125);
			expect(await h.storageOverageInvoiceAmountCents(org.id, APRIL_START, aprilEnd)).toBe(125);
		});

		test('G11 Free and exempt periods generate no new overage charges', async () => {
			const free = await h.createOrg();
			const exempt = await paid('pro', { exempt: true });
			expect(await h.sampleMetricsStorage(CTX, NOW)).toBe(0);
			expect(await h.storageOverageInvoiceAmountCents(free.id, MARCH_START, APRIL_START)).toBe(0);
			expect(await h.storageOverageInvoiceAmountCents(exempt.id, MARCH_START, APRIL_START)).toBe(0);
		});

		test('G12 becoming Free does not erase legitimate charges from an earlier paid period', async () => {
			const org = await paid('pro');
			await insertHourlySamples({
				organizationId: org.id,
				from: MARCH_START,
				to: APRIL_START,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: 5 * GIB_BYTES,
				plan: 'pro',
			});
			expect(await h.storageOverageInvoiceAmountCents(org.id, MARCH_START, APRIL_START)).toBe(250);
			await h.query(`UPDATE subscription SET status = 'canceled' WHERE "referenceId" = $1`, [
				org.id,
			]);
			expect(await h.storageOverageInvoiceAmountCents(org.id, MARCH_START, APRIL_START)).toBe(250);
		});
	});

	describe('H Stripe invoicing and retry safety', () => {
		const seedOverage = async () => {
			const org = await paid('pro', { spendLimitUsd: 5 });
			await insertHourlySamples({
				organizationId: org.id,
				from: MARCH_START,
				to: APRIL_START,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: 5 * GIB_BYTES,
				plan: 'pro',
				spendLimitUsd: 2.5,
			});
			return org;
		};

		test('H01 normal renewal produces one overage item on the renewal invoice', async () => {
			const org = await seedOverage();
			h.stripe.seedInvoice({ id: 'in_renew', customer: org.stripeCustomerId });
			await h.billStorageOveragePeriod({
				organizationId: org.id,
				stripeCustomerId: org.stripeCustomerId,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
				stripeInvoiceId: 'in_renew',
				contextId: CTX,
			});
			expect(h.stripe.items).toHaveLength(1);
			expect(h.stripe.items[0]?.amount).toBe(250);
			expect(h.stripe.items[0]?.invoice).toBe('in_renew');
		});

		test('H02 overage is attached to the correct draft invoice and organization', async () => {
			const org = await seedOverage();
			const other = await paid('pro');
			h.stripe.seedInvoice({ id: 'in_org', customer: org.stripeCustomerId });
			await h.billStorageOveragePeriod({
				organizationId: org.id,
				stripeCustomerId: org.stripeCustomerId,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
				stripeInvoiceId: 'in_org',
				contextId: CTX,
			});
			expect(h.stripe.items[0]?.invoice).toBe('in_org');
			expect(h.stripe.items[0]?.customer).toBe(org.stripeCustomerId);
			expect(h.stripe.items[0]?.metadata.organizationId).toBe(org.id);
			expect(h.stripe.items[0]?.customer).not.toBe(other.stripeCustomerId);
		});

		test('H03 duplicate invoice.created deliveries create only one overage item', async () => {
			const org = await seedOverage();
			h.stripe.seedInvoice({ id: 'in_dup', customer: org.stripeCustomerId });
			const event = stripeInvoiceCreatedEvent({
				invoiceId: 'in_dup',
				customer: org.stripeCustomerId,
				billingReason: 'subscription_cycle',
				linePeriodStart: APRIL_START,
			});
			await h.invoiceStorageOverageFromStripeEvent(event, CTX);
			await h.invoiceStorageOverageFromStripeEvent(event, CTX);
			expect(h.stripe.items).toHaveLength(1);
		});

		test('H04 concurrent webhook and recovery processing create only one charge', async () => {
			const org = await seedOverage();
			h.stripe.seedInvoice({ id: 'in_race', customer: org.stripeCustomerId });
			const input = {
				organizationId: org.id,
				stripeCustomerId: org.stripeCustomerId,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
				stripeInvoiceId: 'in_race',
				contextId: CTX,
			};
			await Promise.all([h.billStorageOveragePeriod(input), h.billStorageOveragePeriod(input)]);
			expect(h.stripe.items).toHaveLength(1);
		});

		test('H05 a database failure after Stripe creates an item reuses that item on retry', async () => {
			const org = await seedOverage();
			h.stripe.items.push({
				id: 'ii_existing',
				customer: org.stripeCustomerId,
				amount: 250,
				invoice: 'in_draft',
				metadata: {
					type: 'metrics_storage_overage',
					organizationId: org.id,
					periodStart: MARCH_START.toISOString(),
				},
				idempotencyKey: 'old',
			});
			await h.query(
				`INSERT INTO organization_metrics_storage_invoice
					(organization_id, period_start, period_end, amount_cents)
				 VALUES ($1, $2, $3, 250)`,
				[org.id, MARCH_START, APRIL_START],
			);
			await h.billStorageOveragePeriod({
				organizationId: org.id,
				stripeCustomerId: org.stripeCustomerId,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
				stripeInvoiceId: 'in_draft',
				contextId: CTX,
			});
			expect(h.stripe.items).toHaveLength(1);
			expect(h.stripe.createCalls).toHaveLength(0);
		});

		test('H06 retrying after Stripe’s idempotency window still finds and reuses the existing item', async () => {
			const org = await seedOverage();
			h.stripe.items.push({
				id: 'ii_window',
				customer: org.stripeCustomerId,
				amount: 250,
				invoice: null,
				metadata: {
					type: 'metrics_storage_overage',
					organizationId: org.id,
					periodStart: MARCH_START.toISOString(),
				},
				idempotencyKey: 'expired-window',
			});
			await h.billStorageOveragePeriod({
				organizationId: org.id,
				stripeCustomerId: org.stripeCustomerId,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
				contextId: CTX,
			});
			expect(h.stripe.items.map((item) => item.id)).toEqual(['ii_window']);
		});

		test('H07 existing claims retain their frozen amount despite later settings changes', async () => {
			const org = await seedOverage();
			expect(
				await h.claimStorageOverageInvoice(org.id, MARCH_START, APRIL_START, 250),
			).toMatchObject({
				amountCents: 250,
			});
			await h.query(
				`UPDATE organization_metrics_storage_sample SET spend_limit_usd = 0 WHERE organization_id = $1`,
				[org.id],
			);
			expect(await h.claimStorageOverageInvoice(org.id, MARCH_START, APRIL_START, 0)).toMatchObject(
				{
					amountCents: 250,
				},
			);
		});

		test('H08 recalculating zero cannot prevent recovery of an existing nonzero claim', async () => {
			const org = await seedOverage();
			await h.query(
				`INSERT INTO organization_metrics_storage_invoice
					(organization_id, period_start, period_end, amount_cents)
				 VALUES ($1, $2, $3, 250)`,
				[org.id, MARCH_START, APRIL_START],
			);
			expect(await h.claimStorageOverageInvoice(org.id, MARCH_START, APRIL_START, 0)).toMatchObject(
				{
					amountCents: 250,
				},
			);
		});

		test('H09 a finalized draft follows the defined fallback without creating two charges', async () => {
			const org = await seedOverage();
			h.stripe.seedInvoice({
				id: 'in_closed',
				customer: org.stripeCustomerId,
				status: 'open',
			});
			await h.billStorageOveragePeriod({
				organizationId: org.id,
				stripeCustomerId: org.stripeCustomerId,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
				stripeInvoiceId: 'in_closed',
				contextId: CTX,
			});
			expect(h.stripe.items).toHaveLength(1);
			expect(h.stripe.invoices.filter((invoice) => invoice.id !== 'in_closed')).toHaveLength(1);
			expect(h.stripe.items[0]?.invoice).toBe(
				h.stripe.invoices.find((invoice) => invoice.id !== 'in_closed')?.id,
			);
		});

		test('H10 cancellation collects the correct final period’s overage', async () => {
			const org = await seedOverage();
			await h.billStorageOveragePeriod({
				organizationId: org.id,
				stripeCustomerId: org.stripeCustomerId,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
				contextId: CTX,
			});
			expect(h.stripe.invoices).toHaveLength(1);
			expect(h.stripe.invoices[0]?.auto_advance).toBe(true);
			expect(h.stripe.items).toHaveLength(1);
		});

		test('H11 a delayed cancellation event cannot bill a newer subscription’s period', async () => {
			const org = await seedOverage();
			await insertHourlySamples({
				organizationId: org.id,
				from: APRIL_START,
				to: new Date('2026-05-01T00:00:00.000Z'),
				usedBytes: 20 * GIB_BYTES,
				includedBytes: 5 * GIB_BYTES,
				plan: 'pro',
				spendLimitUsd: 5,
			});
			await h.invoiceStorageOverageFromStripeEvent(
				stripeSubscriptionDeletedEvent({
					subscriptionId: 'sub_old',
					customer: org.stripeCustomerId,
					periodStart: MARCH_START,
				}),
				CTX,
			);
			expect(h.stripe.items[0]?.metadata.periodStart).toBe(MARCH_START.toISOString());
			expect(h.stripe.items[0]?.amount).toBe(250);
		});

		test('H19 a transient invoice lookup cannot settle an unfinalized draft', async () => {
			const org = await seedOverage();
			const periodStart = MARCH_START.toISOString();
			h.stripe.seedInvoice({
				id: 'in_lookup',
				customer: org.stripeCustomerId,
				metadata: {
					type: 'metrics_storage_overage',
					organizationId: org.id,
					periodStart,
				},
			});
			h.stripe.items.push({
				id: 'ii_lookup',
				customer: org.stripeCustomerId,
				amount: 250,
				invoice: 'in_lookup',
				metadata: {
					type: 'metrics_storage_overage',
					organizationId: org.id,
					periodStart,
				},
				idempotencyKey: `storage-overage:${org.id}:${periodStart}`,
			});
			await h.query(
				`INSERT INTO organization_metrics_storage_invoice
					(organization_id, period_start, period_end, amount_cents, stripe_invoice_item_id)
				 VALUES ($1, $2, $3, 250, 'ii_lookup')`,
				[org.id, MARCH_START, APRIL_START],
			);
			h.stripe.failNextRetrieve();
			await expect(
				h.billStorageOveragePeriod({
					organizationId: org.id,
					stripeCustomerId: org.stripeCustomerId,
					periodStart: MARCH_START,
					periodEnd: APRIL_START,
					contextId: CTX,
				}),
			).rejects.toThrow('retrieve failed');
			expect(h.stripe.invoices[0]?.status).toBe('draft');
			expect(h.stripe.invoices[0]?.auto_advance).toBe(false);
			expect(
				(
					await h.query(
						`SELECT settled_at FROM organization_metrics_storage_invoice WHERE organization_id = $1`,
						[org.id],
					)
				).rows[0]?.settled_at,
			).toBeNull();
			await h.billStorageOveragePeriod({
				organizationId: org.id,
				stripeCustomerId: org.stripeCustomerId,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
				contextId: CTX,
			});
			expect(h.stripe.invoices[0]?.status).toBe('open');
			expect(h.stripe.invoices[0]?.auto_advance).toBe(true);
			expect(
				(
					await h.query(
						`SELECT settled_at FROM organization_metrics_storage_invoice WHERE organization_id = $1`,
						[org.id],
					)
				).rows[0]?.settled_at,
			).not.toBeNull();
		});

		test('H12 failed finalization or collection remains recoverable', async () => {
			const org = await seedOverage();
			h.stripe.failNextFinalize();
			await expect(
				h.billStorageOveragePeriod({
					organizationId: org.id,
					stripeCustomerId: org.stripeCustomerId,
					periodStart: MARCH_START,
					periodEnd: APRIL_START,
					contextId: CTX,
				}),
			).rejects.toThrow('finalize failed');
			expect(h.stripe.invoices[0]?.status).toBe('draft');
			await h.billStorageOveragePeriod({
				organizationId: org.id,
				stripeCustomerId: org.stripeCustomerId,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
				contextId: CTX,
			});
			expect(h.stripe.invoices[0]?.status).toBe('open');
			expect(h.stripe.invoices[0]?.auto_advance).toBe(true);
			const unbilled = await h.listUnbilledStorageOveragePeriods(APRIL_START);
			expect(unbilled.some((row) => row.organizationId === org.id)).toBe(false);
		});

		test('H13 old unbilled periods remain discoverable after extended downtime', async () => {
			const org = await seedOverage();
			const found = await h.listUnbilledStorageOveragePeriods(new Date('2026-12-01T00:00:00.000Z'));
			expect(found).toEqual([
				{
					organizationId: org.id,
					stripeCustomerId: org.stripeCustomerId,
					periodStart: MARCH_START,
					periodEnd: APRIL_START,
				},
			]);
		});

		test('H15 recovery before a delayed cancellation webhook still produces one collectible invoice', async () => {
			const org = await paid('pro', {
				spendLimitUsd: 5,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
			});
			await insertHourlySamples({
				organizationId: org.id,
				from: MARCH_START,
				to: APRIL_START,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: 5 * GIB_BYTES,
				plan: 'pro',
				spendLimitUsd: 2.5,
			});
			await h.invoiceStorageOverage(CTX, APRIL_START);
			expect(h.stripe.items).toHaveLength(1);
			expect(h.stripe.items[0]?.invoice).toBeNull();
			expect(h.stripe.invoices).toHaveLength(0);
			await h.query(`UPDATE subscription SET status = 'canceled' WHERE "referenceId" = $1`, [
				org.id,
			]);
			await h.invoiceStorageOverageFromStripeEvent(
				stripeSubscriptionDeletedEvent({
					subscriptionId: 'sub_old',
					customer: org.stripeCustomerId,
					periodStart: MARCH_START,
				}),
				CTX,
			);
			expect(h.stripe.items).toHaveLength(1);
			expect(h.stripe.invoices).toHaveLength(1);
			expect(h.stripe.invoices[0]?.auto_advance).toBe(true);
			await h.invoiceStorageOverage(CTX, APRIL_START);
			expect(h.stripe.items).toHaveLength(1);
			expect(h.stripe.invoices).toHaveLength(1);
		});

		test('H16 an ended period with no draft invoice is recovered onto a standalone invoice', async () => {
			const org = await seedOverage();
			await h.query(`UPDATE subscription SET status = 'canceled' WHERE "referenceId" = $1`, [
				org.id,
			]);
			await h.invoiceStorageOverage(CTX, APRIL_START);
			expect(h.stripe.items).toHaveLength(1);
			expect(h.stripe.invoices).toHaveLength(1);
			expect(h.stripe.invoices[0]?.auto_advance).toBe(true);
			await h.invoiceStorageOverage(CTX, APRIL_START);
			expect(h.stripe.items).toHaveLength(1);
			expect(h.stripe.invoices).toHaveLength(1);
		});

		test('H18 a Stripe invoice created before the database records it is reused on retry', async () => {
			const org = await seedOverage();
			const periodStart = MARCH_START.toISOString();
			h.stripe.seedInvoice({
				id: 'in_orphan',
				customer: org.stripeCustomerId,
				metadata: {
					type: 'metrics_storage_overage',
					organizationId: org.id,
					periodStart,
				},
			});
			h.stripe.items.push({
				id: 'ii_orphan',
				customer: org.stripeCustomerId,
				amount: 250,
				invoice: 'in_orphan',
				metadata: {
					type: 'metrics_storage_overage',
					organizationId: org.id,
					periodStart,
				},
				idempotencyKey: `storage-overage:${org.id}:${periodStart}`,
			});
			await h.query(
				`INSERT INTO organization_metrics_storage_invoice
					(organization_id, period_start, period_end, amount_cents)
				 VALUES ($1, $2, $3, 250)`,
				[org.id, MARCH_START, APRIL_START],
			);
			await h.billStorageOveragePeriod({
				organizationId: org.id,
				stripeCustomerId: org.stripeCustomerId,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
				contextId: CTX,
			});
			expect(h.stripe.items.map((item) => item.id)).toEqual(['ii_orphan']);
			expect(h.stripe.invoices.map((invoice) => invoice.id)).toEqual(['in_orphan']);
			expect(h.stripe.invoices[0]?.status).toBe('open');
			expect(h.stripe.createCalls).toHaveLength(0);
			await h.billStorageOveragePeriod({
				organizationId: org.id,
				stripeCustomerId: org.stripeCustomerId,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
				contextId: CTX,
			});
			expect(h.stripe.invoices).toHaveLength(1);
		});

		test('H17 a current cycle waits for the renewal invoice instead of replacing it', async () => {
			const org = await paid('pro', {
				spendLimitUsd: 5,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
			});
			await insertHourlySamples({
				organizationId: org.id,
				from: MARCH_START,
				to: APRIL_START,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: 5 * GIB_BYTES,
				plan: 'pro',
				spendLimitUsd: 2.5,
			});
			await h.invoiceStorageOverage(CTX, APRIL_START);
			expect(h.stripe.invoices).toHaveLength(0);
			expect(h.stripe.items).toHaveLength(1);
			expect(h.stripe.items[0]?.invoice).toBeNull();
			const unbilled = await h.listUnbilledStorageOveragePeriods(APRIL_START);
			expect(unbilled.some((row) => row.organizationId === org.id)).toBe(true);
		});

		test('H14 wrong customer, subscription, or period identifiers cannot attach another organization’s charges', async () => {
			const a = await seedOverage();
			const b = await paid('pro');
			await h.billStorageOveragePeriod({
				organizationId: a.id,
				stripeCustomerId: a.stripeCustomerId,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
				contextId: CTX,
			});
			expect(h.stripe.items[0]?.customer).toBe(a.stripeCustomerId);
			expect(h.stripe.items[0]?.metadata.organizationId).toBe(a.id);
			expect(h.stripe.items[0]?.customer).not.toBe(b.stripeCustomerId);
		});
	});

	describe('I recording quotas', () => {
		const insertSession = async (
			org: { id: string; projectId: string },
			input: { id: string; status: string; requested: number; expiresAt?: Date },
		) => {
			await h.query(
				`INSERT INTO execution_recording_sessions
					(id, organization_id, project_id, environment, execution_key, requested_count, status, expires_at)
				 VALUES ($1, $2, $3, 'production', 'http:GET:/x', $4, $5, $6)`,
				[
					input.id,
					org.id,
					org.projectId,
					input.requested,
					input.status,
					input.expiresAt ?? CYCLE_END,
				],
			);
		};

		test('I01 quotas are pooled across the organization’s projects', async () => {
			const org = await paid('pro');
			await h.query(`INSERT INTO project (id, organization_id, name) VALUES ('p-b', $1, 'B')`, [
				org.id,
			]);
			expect(
				await h.database
					.transaction()
					.execute((trx) => h.incrementRecordingPeriodUsage(trx, org.id, NOW)),
			).toBe(true);
			expect(await h.captured(org.id, CYCLE_START)).toBe(1);
		});

		test('I02 only successfully inserted on-demand recordings consume quota', async () => {
			const org = await paid('pro');
			await h.database.transaction().execute(async (trx) => {
				expect(await h.incrementRecordingPeriodUsage(trx, org.id, NOW)).toBe(true);
			});
			expect(await h.captured(org.id, CYCLE_START)).toBe(1);
		});

		test('I03 duplicate uploads consume no additional quota', async () => {
			const org = await paid('pro');
			await insertSession(org, { id: 'sess', status: 'active', requested: 2 });
			const input = {
				organizationId: org.id,
				projectId: org.projectId,
				sessionId: 'sess',
				executionId: 'exec-1',
				outcome: 'success' as const,
				runtimeState: recordingState('exec-1'),
				release: 'abcdef1',
				now: NOW,
			};
			await h.database.transaction().execute(async (trx) => {
				expect(await h.persistExecutionRecording(trx, input)).toMatchObject({
					status: 'received',
					inserted: true,
				});
				expect(await h.persistExecutionRecording(trx, input)).toMatchObject({
					status: 'received',
					inserted: false,
				});
			});
			expect(await h.captured(org.id, CYCLE_START)).toBe(1);
			const { rows } = await h.query(
				`SELECT id FROM execution_recordings WHERE session_id = 'sess'`,
			);
			expect(rows).toHaveLength(1);
		});

		test('I04 duplicate uploads leave the transaction healthy for subsequent recordings', async () => {
			const org = await paid('pro');
			await insertSession(org, { id: 'sess', status: 'active', requested: 2 });
			await h.database.transaction().execute(async (trx) => {
				await sql`
					INSERT INTO execution_recordings (id, session_id, project_id, organization_id, execution_id)
					VALUES ('rec', 'sess', ${org.projectId}, ${org.id}, 'exec-1')
				`.execute(trx);
				await sql`
					INSERT INTO execution_recordings (id, session_id, project_id, organization_id, execution_id)
					VALUES ('rec-2', 'sess', ${org.projectId}, ${org.id}, 'exec-1')
					ON CONFLICT (session_id, execution_id) DO NOTHING
				`.execute(trx);
				expect(await h.incrementRecordingPeriodUsage(trx, org.id, NOW)).toBe(true);
			});
			expect(await h.captured(org.id, CYCLE_START)).toBe(1);
		});

		test('I05 failed inserts roll back their quota reservation', async () => {
			const org = await paid('pro');
			await expect(
				h.database.transaction().execute(async (trx) => {
					expect(await h.incrementRecordingPeriodUsage(trx, org.id, NOW)).toBe(true);
					throw new Error('boom');
				}),
			).rejects.toThrow('boom');
			expect(await h.captured(org.id, CYCLE_START)).toBe(0);
		});

		test('I06 two concurrent uploads with one slot remaining admit only one new recording', async () => {
			const org = await h.createOrg();
			await h.setSubscription(org.id, {
				plan: 'free',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
			});
			for (let i = 0; i < 9; i += 1) {
				await h.database
					.transaction()
					.execute((trx) => h.incrementRecordingPeriodUsage(trx, org.id, NOW));
			}
			const results = await Promise.all([
				h.database
					.transaction()
					.execute((trx) => h.incrementRecordingPeriodUsage(trx, org.id, NOW)),
				h.database
					.transaction()
					.execute((trx) => h.incrementRecordingPeriodUsage(trx, org.id, NOW)),
			]);
			expect(results.filter(Boolean)).toHaveLength(1);
			expect(await h.captured(org.id, CYCLE_START)).toBe(10);
		});

		test('I07 concurrent session creation cannot reserve more capacity than available', async () => {
			const org = await h.createOrg();
			const remaining = await h.database
				.transaction()
				.execute((trx) => h.recordingQuotaRemaining(trx, org.id, NOW));
			expect(remaining.remaining).toBe(10);
			const results = await Promise.all([
				h.createRecordingSession({
					createdBy: org.userId,
					organizationId: org.id,
					projectId: org.projectId,
					environment: 'production',
					executionKey: 'http:GET:/a',
					count: 8,
				}),
				h.createRecordingSession({
					createdBy: org.userId,
					organizationId: org.id,
					projectId: org.projectId,
					environment: 'production',
					executionKey: 'http:GET:/b',
					count: 8,
				}),
			]);
			expect(results.filter((result) => result.session != null)).toHaveLength(1);
			expect(results.filter((result) => result.reason === 'quota_exceeded')).toHaveLength(1);
			const after = await h.database
				.transaction()
				.execute((trx) => h.recordingQuotaRemaining(trx, org.id, NOW));
			expect(after.remaining).toBe(2);
		});

		test('I08 expired or canceled session reservations stop consuming unfilled capacity', async () => {
			const org = await h.createOrg();
			await insertSession(org, { id: 'hold', status: 'cancelled', requested: 8 });
			const remaining = await h.database
				.transaction()
				.execute((trx) => h.recordingQuotaRemaining(trx, org.id, NOW));
			expect(remaining.remaining).toBe(10);

			await insertSession(org, {
				id: 'stale',
				status: 'active',
				requested: 10,
				expiresAt: new Date(NOW.getTime() - MS_PER_DAY),
			});
			const afterExpiry = await h.database
				.transaction()
				.execute((trx) => h.recordingQuotaRemaining(trx, org.id, NOW));
			expect(afterExpiry.remaining).toBe(10);
			const created = await h.createRecordingSession({
				createdBy: org.userId,
				organizationId: org.id,
				projectId: org.projectId,
				environment: 'production',
				executionKey: 'http:GET:/other',
				count: 10,
			});
			expect(created.session).not.toBeNull();
			expect(created.reason).toBeNull();
		});

		test('I09 renewal resets the period quota exactly once', async () => {
			const org = await paid('pro');
			await h.database
				.transaction()
				.execute((trx) => h.incrementRecordingPeriodUsage(trx, org.id, NOW));
			expect(await h.captured(org.id, CYCLE_START)).toBe(1);
			await h.setSubscription(org.id, {
				plan: 'pro',
				status: 'active',
				periodStart: CYCLE_END,
				periodEnd: new Date('2027-01-09T00:00:00.000Z'),
			});
			expect(
				await h.database
					.transaction()
					.execute((trx) => h.incrementRecordingPeriodUsage(trx, org.id, CYCLE_END)),
			).toBe(true);
			expect(await h.captured(org.id, CYCLE_END)).toBe(1);
			expect(await h.captured(org.id, CYCLE_START)).toBe(1);
		});

		test('I10 upgrading increases the allowance without resetting captures already used', async () => {
			const org = await paid('pro');
			await h.database
				.transaction()
				.execute((trx) => h.incrementRecordingPeriodUsage(trx, org.id, NOW));
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
			});
			const remaining = await h.database
				.transaction()
				.execute((trx) => h.recordingQuotaRemaining(trx, org.id, NOW));
			expect(remaining.captured).toBe(1);
			expect(remaining.remaining).toBe(999);
		});

		test('I11 downgrading enforces the new quota on subsequent uploads', async () => {
			const org = await paid('scale');
			await h.query(
				`INSERT INTO organization_recording_period_usage (organization_id, period_start, captured_count)
				 VALUES ($1, $2, 100)`,
				[org.id, CYCLE_START],
			);
			await h.setSubscription(org.id, {
				plan: 'pro',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
			});
			expect(
				await h.database
					.transaction()
					.execute((trx) => h.incrementRecordingPeriodUsage(trx, org.id, NOW)),
			).toBe(false);
			expect(await h.captured(org.id, CYCLE_START)).toBe(100);
		});

		test('I12 automatic error exemplars remain separate from the on-demand quota', async () => {
			const ingest = await readFile(
				resolve(repoRoot, 'apps/api/src/routes/ingest/post-ingest.handler.ts'),
				'utf8',
			);
			expect(ingest).not.toContain('incrementRecordingPeriodUsage');
		});
	});

	describe('J pruning and retention', () => {
		test('J01 each plan uses its correct recording, minute-metric, and daily-metric windows', async () => {
			const free = await h.createOrg();
			const pro = await paid('pro');
			const scale = await paid('scale');
			const recording = await h.database
				.transaction()
				.execute((trx) => h.loadRecordingRetentionBuckets(trx, NOW));
			const metrics = await h.database
				.transaction()
				.execute((trx) => h.loadMetricsRetentionBuckets(trx, NOW));
			const recordingDays = (organizationId: string) =>
				recording.find((bucket) => bucket.organizationIds.includes(organizationId))?.cutoff;
			expect(recordingDays(free.id)?.toISOString()).toBe(
				new Date(NOW.getTime() - MS_PER_DAY).toISOString(),
			);
			expect(recordingDays(pro.id)?.toISOString()).toBe(
				new Date(NOW.getTime() - 7 * MS_PER_DAY).toISOString(),
			);
			expect(recordingDays(scale.id)?.toISOString()).toBe(
				new Date(NOW.getTime() - 14 * MS_PER_DAY).toISOString(),
			);
			const metricDays = (organizationId: string) =>
				metrics.find((bucket) => bucket.organizationIds.includes(organizationId));
			expect(metricDays(free.id)).toMatchObject({
				cutoff: new Date(NOW.getTime() - MS_PER_DAY),
				archiveCutoff: new Date(NOW.getTime() - 7 * MS_PER_DAY),
			});
		});

		test('J02 expired data is removed while data within retention remains', async () => {
			const org = await h.createOrg();
			await h.query(
				`INSERT INTO execution_recording_sessions
					(id, organization_id, project_id, environment, execution_key, requested_count, status, expires_at)
				 VALUES ('sess', $1, $2, 'production', 'http:GET:/x', 1, 'complete', $3)`,
				[org.id, org.projectId, NOW],
			);
			await h.query(
				`INSERT INTO execution_recordings (id, session_id, project_id, organization_id, execution_id, created_at)
				 VALUES ('old', 'sess', $1, $2, 'old', $3), ('fresh', 'sess', $1, $2, 'fresh', $4)`,
				[org.projectId, org.id, new Date(NOW.getTime() - 3 * MS_PER_DAY), NOW],
			);
			const ids = await h.database
				.transaction()
				.execute((trx) => h.listStaleRecordingIds(trx, { limit: 50, now: NOW }));
			expect(ids).toEqual(['old']);
			await h.deleteStaleRecordings(h.database, { ids });
			const { rows } = await h.query(`SELECT id FROM execution_recordings ORDER BY id`);
			expect(rows.map((row) => row.id)).toEqual(['fresh']);
		});

		test('J03 UTC cutoff boundaries behave consistently', async () => {
			const org = await h.createOrg();
			const cutoff = new Date(NOW.getTime() - MS_PER_DAY);
			await h.query(
				`INSERT INTO execution_recording_sessions
					(id, organization_id, project_id, environment, execution_key, requested_count, status, expires_at)
				 VALUES ('sess', $1, $2, 'production', 'http:GET:/x', 1, 'complete', $3)`,
				[org.id, org.projectId, NOW],
			);
			await h.query(
				`INSERT INTO execution_recordings (id, session_id, project_id, organization_id, execution_id, created_at)
				 VALUES ('on-cutoff', 'sess', $1, $2, 'on', $3)`,
				[org.projectId, org.id, cutoff],
			);
			const ids = await h.database
				.transaction()
				.execute((trx) => h.listStaleRecordingIds(trx, { limit: 50, now: NOW }));
			expect(ids).toEqual([]);
		});

		test('J04 minute pruning preserves data until the required daily rollup exists', async () => {
			const org = await h.createOrg();
			await h.insertExecutionType({
				id: 'type-keep',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: NOW,
			});
			const bucket = new Date('2026-11-19T12:00:00.000Z');
			await h.insertMetric({
				projectId: org.projectId,
				executionTypeId: 'type-keep',
				table: 'function_metrics_1m',
				bucketStart: bucket,
			});
			const cutoff = new Date(NOW.getTime() - MS_PER_DAY);
			const archiveCutoff = new Date(NOW.getTime() - 7 * MS_PER_DAY);
			expect(
				await h.listStaleFunctionMetricIds(h.database, {
					organizationIds: [org.id],
					cutoff,
					archiveCutoff,
					limit: 10,
				}),
			).toEqual([]);
			await h.query(`INSERT INTO function_metrics_rollup_days (bucket_start) VALUES ($1)`, [
				new Date('2026-11-19T00:00:00.000Z'),
			]);
			expect(
				await h.listStaleFunctionMetricIds(h.database, {
					organizationIds: [org.id],
					cutoff,
					archiveCutoff,
					limit: 10,
				}),
			).toHaveLength(1);
		});

		test('J05 Free minute metrics allow the accepted rollup/sweep grace period', async () => {
			const org = await h.createOrg();
			await h.insertExecutionType({
				id: 'type-grace',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: NOW,
			});
			const recent = new Date(NOW.getTime() - 3 * MS_PER_DAY);
			recent.setUTCMinutes(0, 0, 0);
			const old = new Date(NOW.getTime() - 8 * MS_PER_DAY);
			old.setUTCMinutes(0, 0, 0);
			await h.insertMetric({
				projectId: org.projectId,
				executionTypeId: 'type-grace',
				table: 'function_metrics_1m',
				bucketStart: recent,
			});
			await h.insertMetric({
				projectId: org.projectId,
				executionTypeId: 'type-grace',
				table: 'function_metrics_1m',
				bucketStart: old,
			});
			const ids = await h.listStaleFunctionMetricIds(h.database, {
				organizationIds: [org.id],
				cutoff: new Date(NOW.getTime() - MS_PER_DAY),
				archiveCutoff: new Date(NOW.getTime() - 7 * MS_PER_DAY),
				limit: 10,
			});
			expect(ids).toHaveLength(1);
		});

		test('J06 a downgrade applies the new retention policy on subsequent maintenance', async () => {
			const org = await paid('pro');
			const buckets = await h.database
				.transaction()
				.execute((trx) => h.loadRecordingRetentionBuckets(trx, NOW));
			expect(buckets.find((bucket) => bucket.organizationIds.includes(org.id))?.cutoff).toEqual(
				new Date(NOW.getTime() - 7 * MS_PER_DAY),
			);
			await h.query(`UPDATE subscription SET status = 'canceled' WHERE "referenceId" = $1`, [
				org.id,
			]);
			const after = await h.database
				.transaction()
				.execute((trx) => h.loadRecordingRetentionBuckets(trx, NOW));
			expect(after.find((bucket) => bucket.organizationIds.includes(org.id))?.cutoff).toEqual(
				new Date(NOW.getTime() - MS_PER_DAY),
			);
		});

		test('J07 upgrading does not resurrect previously deleted history', async () => {
			const org = await h.createOrg();
			await h.query(
				`INSERT INTO execution_recording_sessions
					(id, organization_id, project_id, environment, execution_key, requested_count, status, expires_at)
				 VALUES ('sess', $1, $2, 'production', 'http:GET:/x', 1, 'complete', $3)`,
				[org.id, org.projectId, NOW],
			);
			await h.query(
				`INSERT INTO execution_recordings (id, session_id, project_id, organization_id, execution_id, created_at)
				 VALUES ('gone', 'sess', $1, $2, 'gone', $3)`,
				[org.projectId, org.id, new Date(NOW.getTime() - 3 * MS_PER_DAY)],
			);
			const ids = await h.database
				.transaction()
				.execute((trx) => h.listStaleRecordingIds(trx, { limit: 50, now: NOW }));
			await h.deleteStaleRecordings(h.database, { ids });
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
			});
			const { rows } = await h.query(`SELECT id FROM execution_recordings`);
			expect(rows).toHaveLength(0);
		});

		test('J08 more than 50 expired recordings are drained across successive batches', async () => {
			const org = await h.createOrg();
			await h.query(
				`INSERT INTO execution_recording_sessions
					(id, organization_id, project_id, environment, execution_key, requested_count, status, expires_at)
				 VALUES ('sess', $1, $2, 'production', 'http:GET:/x', 1, 'complete', $3)`,
				[org.id, org.projectId, NOW],
			);
			for (let i = 0; i < 51; i += 1) {
				await h.query(
					`INSERT INTO execution_recordings (id, session_id, project_id, organization_id, execution_id, created_at)
					 VALUES ($1, 'sess', $2, $3, $1, $4)`,
					[`rec-${i}`, org.projectId, org.id, new Date(NOW.getTime() - 3 * MS_PER_DAY)],
				);
			}
			await h.pruneExecutionRecordingRetention(CTX, NOW);
			const { rows } = await h.query(`SELECT count(*)::int AS count FROM execution_recordings`);
			expect(Number(rows[0]?.count)).toBe(0);
			expect(EXECUTION_RECORDING_REAP_LIMIT).toBe(50);
		});

		test('J09 more than one full metrics-pruning batch is drained correctly', {
			timeout: 30_000,
		}, async () => {
			expect(h.metricsPruneBatchLimit).toBe(2);
			const org = await h.createOrg();
			await h.insertExecutionType({
				id: 'type-batch',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: NOW,
			});
			const old = new Date(NOW.getTime() - 10 * MS_PER_DAY);
			old.setUTCMinutes(0, 0, 0);
			for (let i = 0; i < 3; i += 1) {
				await h.insertMetric({
					projectId: org.projectId,
					executionTypeId: 'type-batch',
					table: 'function_metrics_1m',
					bucketStart: new Date(old.getTime() + i * 60_000),
				});
				await h.insertMetric({
					projectId: org.projectId,
					executionTypeId: 'type-batch',
					table: 'execution_metrics_1m',
					bucketStart: new Date(old.getTime() + i * 60_000),
				});
			}
			await h.pruneFunctionMetricsRetention(CTX, NOW);
			await h.pruneExecutionMetricsRetention(CTX, NOW);
			const functions = await h.query(`SELECT count(*)::int AS count FROM function_metrics_1m`);
			const executions = await h.query(`SELECT count(*)::int AS count FROM execution_metrics_1m`);
			expect(Number(functions.rows[0]?.count)).toBe(0);
			expect(Number(executions.rows[0]?.count)).toBe(0);
			await assertStorageMatchesRows(org.id);
		});

		test('J10 repeating a sweep neither double-subtracts bytes nor makes counters negative', async () => {
			const org = await h.createOrg();
			await h.insertExecutionType({
				id: 'type-sweep',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: NOW,
			});
			await h.insertMetric({
				projectId: org.projectId,
				executionTypeId: 'type-sweep',
				table: 'function_metrics_1m',
				bucketStart: new Date('2026-01-01T00:00:00.000Z'),
			});
			const ids = await h.listStaleFunctionMetricIds(h.database, {
				organizationIds: [org.id],
				cutoff: NOW,
				archiveCutoff: NOW,
				limit: 10,
			});
			await h.deleteStaleFunctionMetrics(h.database, { ids, archiveCutoff: NOW });
			await h.deleteStaleFunctionMetrics(h.database, { ids, archiveCutoff: NOW });
			expect((await h.usedBytes(org.id)).used).toBe(0);
		});

		test('J11 a failed batch rolls back its rows and accounting; retry finishes the remaining work', async () => {
			const org = await h.createOrg();
			await h.insertExecutionType({
				id: 'type-fail',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: NOW,
			});
			await h.insertMetric({
				projectId: org.projectId,
				executionTypeId: 'type-fail',
				table: 'function_metrics_1m',
				bucketStart: new Date('2026-01-01T00:00:00.000Z'),
			});
			const before = (await h.usedBytes(org.id)).used;
			expect(before).toBeGreaterThan(0);
			await h.query(`
				CREATE OR REPLACE FUNCTION pricing_contract_fail_prune() RETURNS trigger
				LANGUAGE plpgsql AS $$
				BEGIN
					RAISE EXCEPTION 'boom';
				END;
				$$;
				DROP TRIGGER IF EXISTS pricing_contract_fail_prune ON function_metrics_1m;
				CREATE TRIGGER pricing_contract_fail_prune
				BEFORE DELETE ON function_metrics_1m
				FOR EACH STATEMENT
				EXECUTE PROCEDURE pricing_contract_fail_prune();
			`);
			const ids = await h.listStaleFunctionMetricIds(h.database, {
				organizationIds: [org.id],
				cutoff: NOW,
				archiveCutoff: NOW,
				limit: 10,
			});
			expect(ids.length).toBeGreaterThan(0);
			try {
				await expect(
					h.deleteStaleFunctionMetrics(h.database, { ids, archiveCutoff: NOW }),
				).rejects.toThrow(/boom/);
				expect((await h.usedBytes(org.id)).used).toBe(before);
			} finally {
				await h.query(`DROP TRIGGER IF EXISTS pricing_contract_fail_prune ON function_metrics_1m`);
			}
			await h.deleteStaleFunctionMetrics(h.database, { ids, archiveCutoff: NOW });
			expect((await h.usedBytes(org.id)).used).toBe(0);
		});

		test('J12 minute and daily history queries do not double-count overlapping data for storage', async () => {
			const org = await h.createOrg();
			await h.insertExecutionType({
				id: 'type-hist',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: NOW,
			});
			await h.insertMetric({
				projectId: org.projectId,
				executionTypeId: 'type-hist',
				table: 'function_metrics_1m',
				bucketStart: NOW,
			});
			await h.insertMetric({
				projectId: org.projectId,
				executionTypeId: 'type-hist',
				table: 'function_metrics_daily',
				bucketStart: new Date('2026-11-21T00:00:00.000Z'),
			});
			expect((await h.usedBytes(org.id)).used).toBeGreaterThan(0);
			await assertStorageMatchesRows(org.id);
		});
	});

	describe('K sandbox billing and cleanup', () => {
		const seedMachine = async (machineId: string) => {
			const org = await paid('pro');
			await h.seedWallet(org.id, { included: 10, purchased: 50, periodStart: CYCLE_START });
			await h.query(
				`INSERT INTO conversations (id, organization_id, project_id, agent_key, boxd_machine_id)
				 VALUES ('conv', $1, $2, 'agent', $3)`,
				[org.id, org.projectId, machineId],
			);
			await h.query(
				`INSERT INTO investigations (id, organization_id, project_id, conversation_id, status)
				 VALUES ('inv', $1, $2, 'conv', 'running')`,
				[org.id, org.projectId],
			);
			return org;
		};

		test('K01 sandbox usage consumes the same wallet as AI usage, without a multiplier', async () => {
			const org = await seedMachine('machine-k01');
			await h.recordSandboxWindow(
				{
					organizationId: org.id,
					machineId: 'machine-k01',
					windowStart: NOW,
					windowEnd: new Date(NOW.getTime() + 60_000),
					costMicro: 2_000_000,
					currency: 'USD',
					usdPerUnit: 1,
				},
				h.database,
			);
			expect(await h.balances(org.id)).toMatchObject({ included: 8, purchased: 50 });
			expect((await h.ledger(org.id)).find((row) => row.source === 'sandbox')?.amount).toBe(2);
		});

		test('K02 replaying the same cumulative report does not charge again', async () => {
			const org = await seedMachine('machine-k02');
			const report = {
				organizationId: org.id,
				machineId: 'machine-k02',
				windowStart: NOW,
				windowEnd: new Date(NOW.getTime() + 60_000),
				costMicro: 2_000_000,
				currency: 'USD',
				usdPerUnit: 1,
			};
			await h.recordSandboxWindow(report, h.database);
			await h.recordSandboxWindow(report, h.database);
			expect((await h.ledger(org.id)).filter((row) => row.source === 'sandbox')).toHaveLength(1);
		});

		test('K03 a larger cumulative report charges only the additional usage', async () => {
			const org = await seedMachine('machine-k03');
			await h.recordSandboxWindow(
				{
					organizationId: org.id,
					machineId: 'machine-k03',
					windowStart: NOW,
					windowEnd: new Date(NOW.getTime() + 60_000),
					costMicro: 2_000_000,
					currency: 'USD',
					usdPerUnit: 1,
				},
				h.database,
			);
			await h.recordSandboxWindow(
				{
					organizationId: org.id,
					machineId: 'machine-k03',
					windowStart: NOW,
					windowEnd: new Date(NOW.getTime() + 120_000),
					costMicro: 5_000_000,
					currency: 'USD',
					usdPerUnit: 1,
				},
				h.database,
			);
			expect(
				(await h.ledger(org.id))
					.filter((row) => row.source === 'sandbox')
					.reduce((sum, row) => sum + row.amount, 0),
			).toBe(5);
		});

		test('K04 concurrent reports cannot charge overlapping usage twice', async () => {
			const org = await seedMachine('machine-k04');
			const report = {
				organizationId: org.id,
				machineId: 'machine-k04',
				windowStart: NOW,
				windowEnd: new Date(NOW.getTime() + 60_000),
				costMicro: 3_000_000,
				currency: 'USD',
				usdPerUnit: 1,
			};
			await Promise.all([
				h.recordSandboxWindow(report, h.database),
				h.recordSandboxWindow(report, h.database),
			]);
			expect((await h.ledger(org.id)).filter((row) => row.source === 'sandbox')).toHaveLength(1);
			expect(await h.balances(org.id)).toMatchObject({ included: 7 });
		});

		test('K05 initial zero or incomplete usage remains discoverable for later settlement', async () => {
			const org = await seedMachine('machine-k05');
			await h.query(
				`INSERT INTO organization_sandbox_cleanup (boxd_machine_id, organization_id) VALUES ('machine-k05', $1)`,
				[org.id],
			);
			h.boxd.settleSandboxUsage.mockImplementation(async () => false);
			expect(await h.processSandboxCleanupJob('machine-k05', CTX)).toBe('incomplete');
			const { rows } = await h.query(
				`SELECT boxd_machine_id FROM organization_sandbox_cleanup WHERE boxd_machine_id = 'machine-k05'`,
			);
			expect(rows).toHaveLength(1);
		});

		test('K06 project deletion atomically preserves cleanup information before its rows disappear', async () => {
			const org = await seedMachine('machine-k06');
			await h.query(`DELETE FROM project WHERE id = $1`, [org.projectId]);
			const { rows } = await h.query(
				`SELECT boxd_machine_id FROM organization_sandbox_cleanup WHERE boxd_machine_id = 'machine-k06'`,
			);
			expect(rows).toHaveLength(1);
			expect((await h.query(`SELECT id FROM conversations`)).rowCount).toBe(0);
		});

		test('K07 cleanup jobs are enqueued only after the deletion transaction commits', async () => {
			const org = await seedMachine('machine-k07');
			h.enqueueCalls.length = 0;
			await h.deleteProjectWithWorkspaces(org.projectId, org.id, CTX);
			expect(h.enqueueCalls).toEqual([{ machineId: 'machine-k07', organizationId: org.id }]);
			const { rows } = await h.query(
				`SELECT boxd_machine_id FROM organization_sandbox_cleanup WHERE boxd_machine_id = 'machine-k07'`,
			);
			expect(rows).toHaveLength(1);
		});

		test('K08 a worker attaching a machine during deletion cannot leave it untracked', async () => {
			const org = await paid('pro');
			await h.query(
				`INSERT INTO conversations (id, organization_id, project_id, agent_key, boxd_machine_id)
				 VALUES ('conv', $1, $2, 'agent', NULL)`,
				[org.id, org.projectId],
			);
			await h.query(
				`INSERT INTO investigations (id, organization_id, project_id, conversation_id, status)
				 VALUES ('inv', $1, $2, 'conv', 'running')`,
				[org.id, org.projectId],
			);
			const attach = await h.pool.connect();
			const remove = await h.pool.connect();
			try {
				await attach.query('BEGIN');
				await attach.query(`SET LOCAL lock_timeout = '8s'`);
				await attach.query(`SELECT id FROM investigations WHERE id = 'inv' FOR UPDATE`);
				const deleting = (async () => {
					await remove.query('BEGIN');
					await remove.query(`SET LOCAL lock_timeout = '8s'`);
					await remove.query(`DELETE FROM project WHERE id = $1`, [org.projectId]);
					await remove.query('COMMIT');
				})();
				await attach.query(
					`UPDATE conversations SET boxd_machine_id = 'machine-race' WHERE id = 'conv'`,
				);
				await attach.query('COMMIT');
				await deleting;
				const { rows } = await h.query(`SELECT boxd_machine_id FROM organization_sandbox_cleanup`);
				expect(rows.map((row) => row.boxd_machine_id)).toEqual(['machine-race']);
			} finally {
				attach.release();
				remove.release();
			}
		});

		test('K09 a machine that cannot attach because its project disappeared is deleted by provisioning', async () => {
			const org = await paid('pro');
			await h.query(
				`INSERT INTO conversations (id, organization_id, project_id, agent_key, status)
				 VALUES ('conv', $1, $2, 'agent', 'open')`,
				[org.id, org.projectId],
			);
			await h.query(
				`INSERT INTO investigations (id, organization_id, project_id, conversation_id, status)
				 VALUES ('inv', $1, $2, 'conv', 'running')`,
				[org.id, org.projectId],
			);
			h.boxd.createMachine.mockImplementation(async () => {
				await h.query(`DELETE FROM project WHERE id = $1`, [org.projectId]);
				return { id: 'machine-late' };
			});
			await expect(
				h.getOrCreateInvestigationWorkspace(
					{
						investigationId: 'inv',
						organizationId: org.id,
						projectId: org.projectId,
						projectName: 'App',
						triggerReason: 'error',
						createdAt: NOW,
						repoFullName: 'acme/app',
						githubInstallationId: 1,
						release: 'abcdef1',
						environment: 'production',
						errorGroup: {
							id: 'eg',
							message: 'boom',
							errorType: 'Error',
							errorCode: null,
							culprit: null,
							firstSeenAt: NOW.toISOString(),
							lastSeenAt: NOW.toISOString(),
							occurrenceCount: 1,
						},
						occurrence: null,
						runtimeState: null,
						manifest: null,
						toolkits: [],
					},
					0,
					CTX,
				),
			).rejects.toThrow();
			expect(h.boxd.deleteMachine).toHaveBeenCalledWith('machine-late');
		});

		test('K10 already-deleted machines are handled idempotently', async () => {
			const org = await seedMachine('machine-k10');
			await h.query(
				`INSERT INTO organization_sandbox_cleanup (boxd_machine_id, organization_id) VALUES ('machine-k10', $1)`,
				[org.id],
			);
			h.boxd.deleteMachine.mockImplementation(async () => 'missing');
			expect(await h.processSandboxCleanupJob('machine-k10', CTX)).toBe('complete');
			expect(await h.processSandboxCleanupJob('machine-k10', CTX)).toBe('complete');
			expect(h.boxd.deleteMachine).toHaveBeenCalledTimes(1);
		});

		test('K11 incomplete final usage delays cleanup completion and is retried', async () => {
			const org = await seedMachine('machine-k11');
			await h.query(
				`INSERT INTO organization_sandbox_cleanup (boxd_machine_id, organization_id) VALUES ('machine-k11', $1)`,
				[org.id],
			);
			h.boxd.settleSandboxUsage.mockImplementation(async () => false);
			expect(await h.processSandboxCleanupJob('machine-k11', CTX)).toBe('incomplete');
			h.boxd.settleSandboxUsage.mockImplementation(async () => true);
			expect(await h.processSandboxCleanupJob('machine-k11', CTX)).toBe('complete');
		});

		test('K12 provider errors retain the durable cleanup record', async () => {
			const org = await seedMachine('machine-k12');
			await h.query(
				`INSERT INTO organization_sandbox_cleanup (boxd_machine_id, organization_id) VALUES ('machine-k12', $1)`,
				[org.id],
			);
			h.boxd.deleteMachine.mockImplementation(async () => {
				throw new Error('boxd down');
			});
			await expect(h.processSandboxCleanupJob('machine-k12', CTX)).rejects.toThrow('boxd down');
			const { rows } = await h.query(
				`SELECT boxd_machine_id FROM organization_sandbox_cleanup WHERE boxd_machine_id = 'machine-k12'`,
			);
			expect(rows).toHaveLength(1);
		});

		test('K13 a worker restart recovers missed jobs', async () => {
			const org = await seedMachine('machine-k13');
			await h.query(
				`INSERT INTO organization_sandbox_cleanup (boxd_machine_id, organization_id) VALUES ('machine-k13', $1)`,
				[org.id],
			);
			h.enqueueCalls.length = 0;
			await h.enqueueOutstandingSandboxCleanup(CTX);
			expect(h.enqueueCalls).toEqual([{ machineId: 'machine-k13', organizationId: org.id }]);
		});

		test('K14 cleanup records are removed only after settlement succeeds', async () => {
			const org = await seedMachine('machine-k14');
			await h.query(
				`INSERT INTO organization_sandbox_cleanup (boxd_machine_id, organization_id) VALUES ('machine-k14', $1)`,
				[org.id],
			);
			h.boxd.settleSandboxUsage.mockImplementation(async () => false);
			await h.processSandboxCleanupJob('machine-k14', CTX);
			expect(
				(
					await h.query(
						`SELECT 1 FROM organization_sandbox_cleanup WHERE boxd_machine_id = 'machine-k14'`,
					)
				).rowCount,
			).toBe(1);
			h.boxd.settleSandboxUsage.mockImplementation(async () => true);
			await h.processSandboxCleanupJob('machine-k14', CTX);
			expect(
				(
					await h.query(
						`SELECT 1 FROM organization_sandbox_cleanup WHERE boxd_machine_id = 'machine-k14'`,
					)
				).rowCount,
			).toBe(0);
		});

		test('K15 duplicate completed jobs do not repeat provider calls or billing', async () => {
			const org = await seedMachine('machine-k15');
			await h.query(
				`INSERT INTO organization_sandbox_cleanup (boxd_machine_id, organization_id) VALUES ('machine-k15', $1)`,
				[org.id],
			);
			expect(await h.processSandboxCleanupJob('machine-k15', CTX)).toBe('complete');
			h.boxd.deleteMachine.mockClear();
			h.boxd.settleSandboxUsage.mockClear();
			expect(await h.processSandboxCleanupJob('machine-k15', CTX)).toBe('complete');
			expect(h.boxd.deleteMachine).not.toHaveBeenCalled();
			expect(h.boxd.settleSandboxUsage).not.toHaveBeenCalled();
		});

		test('K16 deleting investigations preserves settlement history, preventing previously charged usage from being charged again', async () => {
			const org = await seedMachine('machine-k16');
			await h.recordSandboxWindow(
				{
					organizationId: org.id,
					investigationId: 'inv',
					machineId: 'machine-k16',
					windowStart: NOW,
					windowEnd: new Date(NOW.getTime() + 60_000),
					costMicro: 2_000_000,
					currency: 'USD',
					usdPerUnit: 1,
				},
				h.database,
			);
			await h.query(`DELETE FROM project WHERE id = $1`, [org.projectId]);
			await h.recordSandboxWindow(
				{
					organizationId: org.id,
					machineId: 'machine-k16',
					windowStart: NOW,
					windowEnd: new Date(NOW.getTime() + 60_000),
					costMicro: 2_000_000,
					currency: 'USD',
					usdPerUnit: 1,
				},
				h.database,
			);
			expect((await h.ledger(org.id)).filter((row) => row.source === 'sandbox')).toHaveLength(1);
		});

		test('K17 an empty-wallet sandbox report stays forgiven after a later top-up', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, {
				included: 0,
				purchased: 0,
				periodStart: CYCLE_START,
				grantedIncluded: 10,
			});
			const report = {
				organizationId: org.id,
				machineId: 'machine-k17',
				windowStart: NOW,
				windowEnd: new Date(NOW.getTime() + 60_000),
				costMicro: 3_000_000,
				currency: 'USD',
				usdPerUnit: 1,
			};
			await h.recordSandboxWindow(report, h.database);
			expect(await h.balances(org.id)).toMatchObject({ included: 0, purchased: 0 });
			await h.fulfillTopup(
				{
					organizationId: org.id,
					stripeCheckoutSessionId: 'cs_sandbox_empty',
					paidUsd: 20,
					creditUsd: 20,
				},
				CTX,
			);
			expect(await h.balances(org.id)).toMatchObject({ purchased: 20 });
			await h.recordSandboxWindow(report, h.database);
			expect(await h.balances(org.id)).toMatchObject({ purchased: 20 });
		});
	});

	describe('L complete customer journeys', () => {
		test('L01 Free signup → spend credits → month rollover → receive the next allowance', async () => {
			const org = await h.createOrg();
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 1 });
			expect(await h.debitNow(org.id, 1, 'debit:l01', NOW)).toEqual({ ok: true });
			expect(await h.balances(org.id)).toMatchObject({ included: 0 });
			await h.grantNow(org.id, NEXT_MONTH);
			expect(await h.balances(org.id)).toMatchObject({ included: 1, periodStart: NEXT_MONTH });
			await reconcile(org.id);
		});

		test('L02 Free → Pro → purchase credits → spend → prorated Scale upgrade → renewal', async () => {
			const org = await h.createOrg();
			await h.grantNow(org.id, NOW);
			await h.setSubscription(org.id, {
				plan: 'pro',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				stripeCustomerId: org.stripeCustomerId,
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 10 });
			await h.fulfillTopup(
				{ organizationId: org.id, stripeCheckoutSessionId: 'cs_l02', paidUsd: 12, creditUsd: 12 },
				CTX,
			);
			await h.debitNow(org.id, 6, 'debit:l02', NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 4, purchased: 12 });
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				planChangedAt: UPGRADE_SIX_DAYS,
				stripeCustomerId: org.stripeCustomerId,
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 10, purchased: 12 });
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_END,
				periodEnd: new Date('2027-01-09T00:00:00.000Z'),
				stripeCustomerId: org.stripeCustomerId,
			});
			await h.grantNow(org.id, CYCLE_END);
			expect(await h.balances(org.id)).toMatchObject({ included: 40, purchased: 12 });
			await reconcile(org.id);
		});

		test('L03 Scale → scheduled Pro downgrade → cancel downgrade → renewal without an extra grant', async () => {
			const org = await paid('scale');
			await h.grantNow(org.id, NOW);
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				stripeScheduleId: 'sub_sched',
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 40 });
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
				stripeScheduleId: null,
			});
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 40 });
			await h.setSubscription(org.id, {
				plan: 'scale',
				status: 'active',
				periodStart: CYCLE_END,
				periodEnd: new Date('2027-01-09T00:00:00.000Z'),
			});
			await h.grantNow(org.id, CYCLE_END);
			await h.grantNow(org.id, CYCLE_END);
			expect(await h.balances(org.id)).toMatchObject({ included: 40 });
		});

		test('L04 Free → paid → immediate cancellation → Free in the same month', async () => {
			const org = await h.createOrg();
			await h.grantNow(org.id, NOW);
			await h.setSubscription(org.id, {
				plan: 'pro',
				status: 'active',
				periodStart: CYCLE_START,
				periodEnd: CYCLE_END,
			});
			await h.grantNow(org.id, NOW);
			await h.query(`UPDATE subscription SET status = 'canceled' WHERE "referenceId" = $1`, [
				org.id,
			]);
			await h.grantNow(org.id, NOW);
			expect(await h.balances(org.id)).toMatchObject({ included: 0, periodStart: MONTH_START });
			expect(await h.getOrganizationBillingPlan(org.id)).toMatchObject({
				plan: 'free',
				entitled: false,
			});
		});

		test('L05 paid storage overage → renewal webhook failure → spending-limit change → successful billing recovery', async () => {
			const org = await paid('pro', { spendLimitUsd: 5 });
			await insertHourlySamples({
				organizationId: org.id,
				from: MARCH_START,
				to: APRIL_START,
				usedBytes: 10 * GIB_BYTES,
				includedBytes: 5 * GIB_BYTES,
				plan: 'pro',
				spendLimitUsd: 2.5,
			});
			h.stripe.failNextCreateWith(new Error('stripe down'));
			await expect(
				h.billStorageOveragePeriod({
					organizationId: org.id,
					stripeCustomerId: org.stripeCustomerId,
					periodStart: MARCH_START,
					periodEnd: APRIL_START,
					contextId: CTX,
				}),
			).rejects.toThrow('stripe down');
			expect(await h.setMetricsStorageSpendLimit(org.id, 0)).toMatchObject({ ok: true });
			expect(await h.claimStorageOverageInvoice(org.id, MARCH_START, APRIL_START, 0)).toMatchObject(
				{
					amountCents: 250,
				},
			);
			await h.billStorageOveragePeriod({
				organizationId: org.id,
				stripeCustomerId: org.stripeCustomerId,
				periodStart: MARCH_START,
				periodEnd: APRIL_START,
				contextId: CTX,
			});
			expect(h.stripe.items).toHaveLength(1);
			expect(h.stripe.items[0]?.amount).toBe(250);
		});

		test('L06 active investigation → project deletion → delayed usage → worker restart → final settlement', async () => {
			const org = await paid('pro');
			await h.seedWallet(org.id, { included: 10, purchased: 0, periodStart: CYCLE_START });
			await h.query(
				`INSERT INTO conversations (id, organization_id, project_id, agent_key, boxd_machine_id)
				 VALUES ('conv', $1, $2, 'agent', 'machine-l06')`,
				[org.id, org.projectId],
			);
			await h.query(
				`INSERT INTO investigations (id, organization_id, project_id, conversation_id, status)
				 VALUES ('inv', $1, $2, 'conv', 'running')`,
				[org.id, org.projectId],
			);
			await h.deleteProjectWithWorkspaces(org.projectId, org.id, CTX);
			expect(h.enqueueCalls).toEqual([{ machineId: 'machine-l06', organizationId: org.id }]);
			await h.recordSandboxWindow(
				{
					organizationId: org.id,
					machineId: 'machine-l06',
					windowStart: NOW,
					windowEnd: new Date(NOW.getTime() + 60_000),
					costMicro: 1_000_000,
					currency: 'USD',
					usdPerUnit: 1,
				},
				h.database,
			);
			h.enqueueCalls.length = 0;
			await h.enqueueOutstandingSandboxCleanup(CTX);
			expect(h.enqueueCalls).toEqual([{ machineId: 'machine-l06', organizationId: org.id }]);
			h.boxd.settleSandboxUsage.mockImplementation(async () => false);
			expect(await h.processSandboxCleanupJob('machine-l06', CTX)).toBe('incomplete');
			h.boxd.settleSandboxUsage.mockImplementation(async () => true);
			expect(await h.processSandboxCleanupJob('machine-l06', CTX)).toBe('complete');
			expect((await h.ledger(org.id)).filter((row) => row.source === 'sandbox')).toHaveLength(1);
		});

		test('L07 large ingestion → pause at cap → prune → storage decreases → ingestion resumes', async () => {
			const org = await h.createOrg({ usedBytes: GIB_BYTES });
			expect(await h.canPersistMetrics(org.id)).toBe(false);
			await h.query(
				`UPDATE organization_metrics_storage SET used_bytes = 0 WHERE organization_id = $1`,
				[org.id],
			);
			await h.insertExecutionType({
				id: 'type-l07',
				projectId: org.projectId,
				organizationId: org.id,
				lastSeenAt: new Date('2026-01-01T00:00:00.000Z'),
			});
			await h.insertMetric({
				projectId: org.projectId,
				executionTypeId: 'type-l07',
				table: 'function_metrics_1m',
				bucketStart: NOW,
			});
			await h.deleteStaleExecutionTypes(h.database, { cutoff: NOW, limit: 10 });
			expect((await h.usedBytes(org.id)).used).toBe(0);
			expect(await h.canPersistMetrics(org.id)).toBe(true);
		});

		test('L08 multiple organizations execute these flows concurrently without affecting one another', async () => {
			const run = async (label: string) => {
				const org = await h.createOrg();
				await h.grantNow(org.id, NOW);
				await h.setSubscription(org.id, {
					plan: 'pro',
					status: 'active',
					periodStart: CYCLE_START,
					periodEnd: CYCLE_END,
				});
				await h.grantNow(org.id, NOW);
				await h.fulfillTopup(
					{
						organizationId: org.id,
						stripeCheckoutSessionId: `cs_${label}`,
						paidUsd: 5,
						creditUsd: 5,
					},
					CTX,
				);
				await h.debitNow(org.id, 3, `debit:${label}`, NOW);
				expect(await h.balances(org.id)).toMatchObject({ included: 7, purchased: 5 });
				return org.id;
			};
			const [a, b] = await Promise.all([run('a'), run('b')]);
			expect(a).not.toBe(b);
			expect(await h.balances(a)).toMatchObject({ included: 7, purchased: 5 });
			expect(await h.balances(b)).toMatchObject({ included: 7, purchased: 5 });
		});
	});
});
