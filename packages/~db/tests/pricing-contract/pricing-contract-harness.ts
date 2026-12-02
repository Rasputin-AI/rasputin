import { mock } from 'bun:test';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Kysely, PostgresDialect, type Transaction } from 'kysely';
import pg from 'pg';
import { TABLES } from '~core/constants';
import type { DB } from '../../types';
import { createFakeStripe, FakeStripeInvalidRequestError } from './pricing-contract-stripe';

pg.types.setTypeParser(pg.types.builtins.NUMERIC, Number);

const repoRoot = resolve(import.meta.dir, '../../../..');
const schemaSqlPath = resolve(import.meta.dir, 'pricing-contract-schema.sql');

export const PRICING_CONTRACT_DATABASE_URL = process.env.RESOLUTION_TEST_DATABASE_URL;

export const requirePricingContractDatabase = (): string => {
	if (!PRICING_CONTRACT_DATABASE_URL) {
		throw new Error(
			'RESOLUTION_TEST_DATABASE_URL is required to run pricing-contract.test.ts. Core pricing tests must not skip.',
		);
	}
	return PRICING_CONTRACT_DATABASE_URL;
};

type GrantIncludedPeriod =
	typeof import('../../services/organization-usage-service/lib/grant-included-period').grantIncludedPeriod;
type DebitOrganizationCredits =
	typeof import('../../services/organization-usage-service/lib/debit-organization-credits').debitOrganizationCredits;

export type CreatedOrg = {
	id: string;
	projectId: string;
	userId: string;
	stripeCustomerId: string;
};

export type SubscriptionInput = {
	plan: string;
	status: string;
	periodStart?: Date | null;
	periodEnd?: Date | null;
	planChangedAt?: Date | null;
	cancelAtPeriodEnd?: boolean | null;
	cancelAt?: Date | null;
	stripeSubscriptionId?: string | null;
	stripeScheduleId?: string | null;
	stripeCustomerId?: string | null;
};

export const openPricingContract = async () => {
	const url = requirePricingContractDatabase();
	const schema = `pricing_contract_${crypto.randomUUID().replaceAll('-', '')}`;
	const pool = new pg.Pool({ connectionString: url, options: `-c search_path=${schema}` });
	await pool.query(`CREATE SCHEMA ${schema}`);
	await pool.query(await readFile(schemaSqlPath, 'utf8'));
	const applyMigration = async (file: string) => {
		const contents = await readFile(resolve(repoRoot, 'db/migrations', file), 'utf8');
		const up = contents.split('-- migrate:down')[0];
		if (!up) throw new Error(`missing migrate:up in ${file}`);
		await pool.query(up.replaceAll('public.', `${schema}.`));
	};
	await applyMigration('20261101160000_function_metrics.sql');
	await pool.query(`
		ALTER TABLE functions
		    ADD COLUMN display_name text,
		    ADD COLUMN display_path text
	`);
	await applyMigration('20261107180000_function_metrics_daily.sql');
	await applyMigration('20261109180000_function_metrics_sampled.sql');
	await applyMigration('20261110040000_execution_metrics.sql');
	await applyMigration('20261121120000_pricing_reliability.sql');
	const database = new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });
	const stripe = createFakeStripe();
	const enqueueCalls: { machineId: string; organizationId: string }[] = [];
	const boxd = {
		deleteMachine: mock(async (_id: string): Promise<'deleted' | 'missing'> => 'deleted'),
		settleSandboxUsage: mock(async (_id: string, _contextId: string): Promise<boolean> => true),
		findSnapshot: mock(async (_name: string): Promise<null> => null),
		findMachine: mock(async (_id: string): Promise<null> => null),
		createMachine: mock(
			async (_input: { name: string; isolated: boolean }): Promise<{ id: string }> => {
				throw new Error('unexpected Boxd.createMachine');
			},
		),
	};

	mock.module(resolve(repoRoot, 'packages/~core/logger.ts'), () => ({
		logger: {
			debug() {},
			info() {},
			warning() {},
			error() {},
			createContext: () => 'pricing-contract',
			populateContext() {},
			clearContext() {},
		},
	}));
	mock.module('stripe', () => ({
		default: { errors: { StripeInvalidRequestError: FakeStripeInvalidRequestError } },
		errors: { StripeInvalidRequestError: FakeStripeInvalidRequestError },
	}));
	mock.module(resolve(repoRoot, 'packages/~db/client.ts'), () => ({ db: database, pool }));
	mock.module(resolve(repoRoot, 'packages/~db/index.ts'), () => ({ db: database, pool }));
	mock.module(
		resolve(repoRoot, 'packages/~db/services/organization-llm-usage-service/index.ts'),
		() => ({
			OrganizationLlmUsage: { getOrgSpendByKind: async () => [] },
		}),
	);
	const dbServices = await import('../../services/index.ts');
	mock.module('~db/services', () => dbServices);
	mock.module(
		resolve(repoRoot, 'packages/~integrations/server/stripe/lib/init-stripe-client.ts'),
		() => ({
			getStripeClient: () => stripe.client,
			initStripeClient: async () => {},
		}),
	);
	mock.module(resolve(repoRoot, 'packages/~integrations/server/boxd/boxd.ts'), () => ({
		Boxd: boxd,
	}));
	mock.module(
		resolve(repoRoot, 'packages/~integrations/server/redis/lib/bump-execution-recording-policy.ts'),
		() => ({
			bumpExecutionRecordingPolicy: async () => {},
		}),
	);
	mock.module(resolve(repoRoot, 'packages/~queues/index.ts'), () => ({
		enqueueSandboxCleanup: async (machineId: string, organizationId: string) => {
			enqueueCalls.push({ machineId, organizationId });
		},
		enqueueRunInvestigation: async () => {},
		enqueueRecoverStaleInvestigation: async () => {},
	}));

	const { grantIncludedPeriod } = await import(
		'../../services/organization-usage-service/lib/grant-included-period'
	);
	const { debitOrganizationCredits } = await import(
		'../../services/organization-usage-service/lib/debit-organization-credits'
	);
	const { loadWallet } = await import('../../services/organization-usage-service/lib/load-wallet');
	const { canPersistMetrics } = await import(
		'../../services/organization-usage-service/lib/can-persist-metrics'
	);
	const { assertCanStartAiWork } = await import(
		'../../services/organization-usage-service/lib/assert-can-start-ai-work'
	);
	const { fulfillTopup } = await import(
		'../../services/organization-usage-service/lib/fulfill-topup'
	);
	const { sampleMetricsStorage } = await import(
		'../../services/organization-usage-service/lib/sample-metrics-storage'
	);
	const { storageOverageInvoiceAmountCents } = await import(
		'../../services/organization-usage-service/lib/storage-overage-invoice-amount-cents'
	);
	const { claimStorageOverageInvoice } = await import(
		'../../services/organization-usage-service/lib/claim-storage-overage-invoice'
	);
	const { listUnbilledStorageOveragePeriods } = await import(
		'../../services/organization-usage-service/lib/list-unbilled-storage-overage-periods'
	);
	const { setMetricsStorageSpendLimit } = await import(
		'../../services/organization-usage-service/lib/set-metrics-storage-spend-limit'
	);
	const { recountOrganizationMetricsStorage } = await import(
		'../../services/organization-usage-service/lib/recount-organization-metrics-storage'
	);
	const { incrementRecordingPeriodUsage, releaseRecordingPeriodUsage } = await import(
		'../../services/organization-usage-service/lib/increment-recording-period-usage'
	);
	const { recordingQuotaRemaining } = await import(
		'../../services/organization-usage-service/lib/recording-quota-remaining'
	);
	const { loadMetricsRetentionBuckets } = await import(
		'../../services/organization-usage-service/lib/load-metrics-retention-buckets'
	);
	const { loadRecordingRetentionBuckets } = await import(
		'../../services/organization-usage-service/lib/load-recording-retention-buckets'
	);
	const { recordSandboxWindow } = await import(
		'../../services/organization-usage-service/lib/record-sandbox-window'
	);
	const { getOrganizationBillingPlan } = await import(
		'../../services/organization-usage-service/lib/get-organization-billing-plan'
	);
	const { getOrganizationUsage } = await import(
		'../../services/organization-usage-service/lib/get-organization-usage'
	);
	const { deleteStaleExecutionTypes } = await import(
		'../../services/execution-types-service/lib/delete-stale-execution-types'
	);
	const { listStaleFunctionMetricIds } = await import(
		'../../services/function-metrics-service/lib/list-stale-function-metric-ids'
	);
	const { deleteStaleFunctionMetrics } = await import(
		'../../services/function-metrics-service/lib/delete-stale-function-metrics'
	);
	const { billStorageOveragePeriod } = await import(
		'../../../../packages/~integrations/server/stripe/lib/bill-storage-overage-period'
	);
	const { invoiceStorageOverageFromStripeEvent } = await import(
		'../../../../packages/~integrations/server/stripe/lib/invoice-storage-overage-from-stripe-event'
	);
	const { fulfillStripeUsageTopup } = await import(
		'../../../../apps/api/src/lib/fulfill-stripe-usage-topup'
	);
	const { stampMidCyclePlanChange } = await import(
		'../../../../apps/api/src/lib/stamp-mid-cycle-plan-change'
	);
	const { invoiceStorageOverage } = await import(
		'../../../../packages/~integrations/server/stripe/lib/invoice-storage-overage'
	);
	const { runInvestigationJob } = await import(
		'../../../../apps/worker/src/lib/investigation/run-investigation-job'
	);
	const { recoverStaleInvestigation } = await import(
		'../../../../apps/worker/src/lib/investigation/recover-stale-investigation'
	);
	const { deleteProjectWithWorkspaces } = await import(
		'../../../../apps/api/src/routes/projects/lib/delete-project-with-workspaces'
	);
	const { processSandboxCleanupJob } = await import(
		'../../../../apps/worker/src/lib/sandbox-cleanup/process-sandbox-cleanup-job'
	);
	const { enqueueOutstandingSandboxCleanup } = await import(
		'../../../../apps/worker/src/lib/sandbox-cleanup/enqueue-outstanding-sandbox-cleanup'
	);
	const { listStaleRecordingIds } = await import(
		'../../services/execution-recordings-service/lib/list-stale-recording-ids'
	);
	const { deleteStaleRecordings } = await import(
		'../../services/execution-recordings-service/lib/delete-stale-recordings'
	);
	const { findOrganizationForStripeCustomer } = await import(
		'../../services/organization-usage-service/lib/find-organization-for-stripe-customer'
	);
	const { ingestFunctionMetricsBatch } = await import(
		'../../services/function-metrics-service/lib/ingest-function-metrics-batch'
	);
	const { ingestExecutionMetricsBatch } = await import(
		'../../services/execution-metrics-service/lib/ingest-execution-metrics-batch'
	);
	const { mergeFunctionMetricMinutes } = await import(
		'../../services/function-metrics-service/lib/merge-function-metric-minutes'
	);
	const { mergeExecutionMetricMinutes } = await import(
		'../../services/execution-metrics-service/lib/merge-execution-metric-minutes'
	);
	const { adjustMetricsStorageBytes } = await import(
		'../../services/organization-usage-service/lib/adjust-metrics-storage-bytes'
	);
	const { rollupFunctionMetricDay } = await import(
		'../../services/function-metrics-service/lib/rollup-function-metric-day'
	);
	const { rollupExecutionMetricDay } = await import(
		'../../services/execution-metrics-service/lib/rollup-execution-metric-day'
	);
	const { persistExecutionRecording } = await import(
		'../../../../apps/api/src/routes/ingest/lib/execution-recording/persist-execution-recording'
	);
	const retentionConfigPath = resolve(
		repoRoot,
		'apps/worker/src/lib/retention/retention-config.ts',
	);
	// J09 inserts 3 stale rows; production's 10,000-row limit would finish in one batch.
	mock.module(retentionConfigPath, () => ({
		PRUNE_EXECUTION_RECORDING_BATCH_LIMIT: 1000,
		PRUNE_FUNCTION_METRICS_BATCH_LIMIT: 2,
	}));
	const { pruneExecutionRecordingRetention } = await import(
		'../../../../apps/worker/src/lib/retention/prune-execution-recording'
	);
	const { pruneFunctionMetricsRetention } = await import(
		'../../../../apps/worker/src/lib/retention/prune-function-metrics'
	);
	const { pruneExecutionMetricsRetention } = await import(
		'../../../../apps/worker/src/lib/retention/prune-execution-metrics'
	);
	const { PRUNE_FUNCTION_METRICS_BATCH_LIMIT: metricsPruneBatchLimit } = await import(
		'../../../../apps/worker/src/lib/retention/retention-config'
	);
	const { createRecordingSessionForUser } = await import(
		'../../services/execution-recording-sessions-service/lib/create-recording-session-for-user'
	);
	const { getOrCreateInvestigationWorkspace } = await import(
		'../../../../apps/worker/src/lib/investigation/get-or-create-investigation-workspace'
	);

	const query = (text: string, values?: unknown[]) => pool.query(text, values);

	const createOrg = async (
		input: {
			exempt?: boolean;
			stripeCustomerId?: string | null;
			spendLimitUsd?: number | null;
			usedBytes?: number;
		} = {},
	): Promise<CreatedOrg> => {
		const token = crypto.randomUUID().replaceAll('-', '');
		const id = `org_${token}`;
		const projectId = `proj_${token}`;
		const userId = `user_${token}`;
		const stripeCustomerId =
			input.stripeCustomerId === null ? '' : (input.stripeCustomerId ?? `cus_${token}`);
		await query(
			`INSERT INTO organization (id, name, slug, "stripeCustomerId", usage_exempt)
			 VALUES ($1, $2, $2, $3, $4)`,
			[id, id, stripeCustomerId || null, Boolean(input.exempt)],
		);
		await query(`INSERT INTO "user" (id, email) VALUES ($1, $2)`, [
			userId,
			`${userId}@example.com`,
		]);
		await query(
			`INSERT INTO member (id, "organizationId", "userId", role) VALUES ($1, $2, $3, 'owner')`,
			[`mem_${token}`, id, userId],
		);
		await query(`INSERT INTO project (id, organization_id, name) VALUES ($1, $2, 'App')`, [
			projectId,
			id,
		]);
		await query(`INSERT INTO organization_credit_account (organization_id) VALUES ($1)`, [id]);
		await query(
			`INSERT INTO organization_metrics_storage (organization_id, used_bytes) VALUES ($1, $2)`,
			[id, input.usedBytes ?? 0],
		);
		await query(
			`INSERT INTO organization_billing_settings (organization_id, metrics_storage_spend_limit_usd)
			 VALUES ($1, $2)`,
			[id, input.spendLimitUsd ?? null],
		);
		return { id, projectId, userId, stripeCustomerId };
	};

	const insertSubscription = async (organizationId: string, input: SubscriptionInput) => {
		const id = `sub_${organizationId}_${crypto.randomUUID()}`;
		await query(
			`INSERT INTO subscription (
				id, "referenceId", plan, status, "periodStart", "periodEnd", "planChangedAt",
				"cancelAtPeriodEnd", "cancelAt", "stripeSubscriptionId", "stripeScheduleId", "stripeCustomerId"
			) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
			[
				id,
				organizationId,
				input.plan,
				input.status,
				input.periodStart ?? null,
				input.periodEnd ?? null,
				input.planChangedAt ?? null,
				input.cancelAtPeriodEnd ?? null,
				input.cancelAt ?? null,
				input.stripeSubscriptionId ?? `stripe_sub_${id}`,
				input.stripeScheduleId ?? null,
				input.stripeCustomerId ?? null,
			],
		);
		return id;
	};

	const setSubscription = async (organizationId: string, input: SubscriptionInput) => {
		const previous = await query(
			`SELECT id, plan, "periodStart", "periodEnd" FROM subscription WHERE "referenceId" = $1`,
			[organizationId],
		);
		await query(`DELETE FROM subscription WHERE "referenceId" = $1`, [organizationId]);
		const id = await insertSubscription(organizationId, input);
		const prior = previous.rows.find(
			(row) =>
				row.plan !== input.plan &&
				row.periodStart != null &&
				input.periodStart != null &&
				(row.periodStart as Date).getTime() === input.periodStart.getTime() &&
				row.periodEnd != null &&
				input.periodEnd != null &&
				(row.periodEnd as Date).getTime() === input.periodEnd.getTime(),
		);
		if (!prior) return id;
		await query(
			`INSERT INTO organization_plan_transition (
				organization_id, subscription_id, from_plan, to_plan, period_start, period_end, effective_at
			) VALUES ($1, $2, $3, $4, $5, $6, $7)
			 ON CONFLICT (organization_id, period_start, from_plan, to_plan) DO UPDATE
			 SET effective_at = COALESCE(organization_plan_transition.effective_at, EXCLUDED.effective_at)`,
			[
				organizationId,
				id,
				prior.plan,
				input.plan,
				input.periodStart,
				input.periodEnd,
				input.planChangedAt ?? null,
			],
		);
		return id;
	};

	const grant: GrantIncludedPeriod = (trx, organizationId, now) =>
		grantIncludedPeriod(trx, organizationId, now);

	const grantNow = (organizationId: string, now: Date) =>
		database.transaction().execute((trx) => grantIncludedPeriod(trx, organizationId, now));

	const debit: DebitOrganizationCredits = (trx, input) => debitOrganizationCredits(trx, input);

	const debitNow = (
		organizationId: string,
		amountUsd: number,
		idempotencyKey: string,
		now?: Date,
	) =>
		database.transaction().execute((trx) =>
			debitOrganizationCredits(trx, {
				organizationId,
				amountUsd,
				source: 'llm',
				idempotencyKey,
				now,
			}),
		);

	const balances = async (organizationId: string) => {
		const { rows } = await query(
			`SELECT included_available_usd, purchased_available_usd, included_period_start
			 FROM organization_credit_account WHERE organization_id = $1`,
			[organizationId],
		);
		const row = rows[0];
		return {
			included: Number(row?.included_available_usd ?? 0),
			purchased: Number(row?.purchased_available_usd ?? 0),
			periodStart: (row?.included_period_start as Date | null) ?? null,
		};
	};

	const ledger = async (organizationId: string) => {
		const { rows } = await query(
			`SELECT kind, bucket, source, amount_usd, idempotency_key
			 FROM organization_credit_ledger
			 WHERE organization_id = $1
			 ORDER BY created_at, idempotency_key`,
			[organizationId],
		);
		return rows.map((row) => ({
			kind: row.kind as string,
			bucket: row.bucket as string,
			source: row.source as string,
			amount: Number(row.amount_usd),
			key: row.idempotency_key as string,
		}));
	};

	const ledgerTotal = async (organizationId: string) => {
		const { rows } = await query(
			`SELECT
				COALESCE(SUM(CASE WHEN kind IN ('included_grant', 'purchase', 'hold_release', 'refund') THEN amount_usd ELSE 0 END), 0)
				- COALESCE(SUM(CASE WHEN kind IN ('debit', 'included_expire', 'hold') THEN amount_usd ELSE 0 END), 0)
				AS net
			 FROM organization_credit_ledger WHERE organization_id = $1`,
			[organizationId],
		);
		return Number(rows[0]?.net ?? 0);
	};

	const seedWallet = async (
		organizationId: string,
		input: {
			included: number;
			purchased: number;
			periodStart: Date;
			grantedIncluded?: number;
		},
	) => {
		const grantedIncluded = input.grantedIncluded ?? input.included;
		if (grantedIncluded > 0) {
			await query(
				`INSERT INTO organization_credit_ledger
					(organization_id, kind, bucket, source, amount_usd, idempotency_key)
				 VALUES ($1, 'included_grant', 'included', 'period', $2, $3)
				 ON CONFLICT (idempotency_key) DO NOTHING`,
				[
					organizationId,
					grantedIncluded,
					`included_grant:${organizationId}:${input.periodStart.toISOString()}`,
				],
			);
		}
		const spentIncluded = grantedIncluded - input.included;
		if (spentIncluded > 0) {
			await query(
				`INSERT INTO organization_credit_ledger
					(organization_id, kind, bucket, source, amount_usd, idempotency_key)
				 VALUES ($1, 'debit', 'included', 'llm', $2, $3)
				 ON CONFLICT (idempotency_key) DO NOTHING`,
				[organizationId, spentIncluded, `debit:seed:${organizationId}`],
			);
		}
		if (input.purchased > 0) {
			await query(
				`INSERT INTO organization_credit_ledger
					(organization_id, kind, bucket, source, amount_usd, idempotency_key)
				 VALUES ($1, 'purchase', 'purchased', 'topup', $2, $3)
				 ON CONFLICT (idempotency_key) DO NOTHING`,
				[organizationId, input.purchased, `purchase:seed:${organizationId}`],
			);
		}
		await query(
			`UPDATE organization_credit_account
			 SET included_available_usd = $2, purchased_available_usd = $3, included_period_start = $4
			 WHERE organization_id = $1`,
			[organizationId, input.included, input.purchased, input.periodStart],
		);
	};

	const usedBytes = async (organizationId: string) => {
		const { rows } = await query(
			`SELECT used_bytes, paused_at FROM organization_metrics_storage WHERE organization_id = $1`,
			[organizationId],
		);
		return {
			used: Number(rows[0]?.used_bytes ?? 0),
			pausedAt: (rows[0]?.paused_at as Date | null) ?? null,
		};
	};

	const metricBytes = async (organizationId: string) => {
		const { rows } = await query(
			`SELECT COALESCE(SUM(bytes), 0)::bigint AS bytes FROM (
				SELECT pg_column_size(m.*) AS bytes
				FROM function_metrics_1m AS m
				INNER JOIN project AS p ON p.id = m.project_id
				WHERE p.organization_id = $1
				UNION ALL
				SELECT pg_column_size(m.*)
				FROM function_metrics_daily AS m
				INNER JOIN project AS p ON p.id = m.project_id
				WHERE p.organization_id = $1
				UNION ALL
				SELECT pg_column_size(m.*)
				FROM execution_metrics_1m AS m
				INNER JOIN project AS p ON p.id = m.project_id
				WHERE p.organization_id = $1
				UNION ALL
				SELECT pg_column_size(m.*)
				FROM execution_metrics_daily AS m
				INNER JOIN project AS p ON p.id = m.project_id
				WHERE p.organization_id = $1
			) AS metric_bytes`,
			[organizationId],
		);
		return Number(rows[0]?.bytes ?? 0);
	};

	const ensureFunction = async (projectId: string) => {
		const logicalKey = createHash('sha256').update(`fn:${projectId}`).digest('hex');
		const descriptor = {
			identity_kind: 'stable',
			identity_version: 1,
			binding_name: 'work',
			declaration_kind: 'function',
			is_static: false,
			path: 'src/work.ts',
			package_name: null,
			scopes: [],
			source_basis: 'repository',
		};
		const inserted = await query(
			`INSERT INTO functions (
				project_id, identity_version, logical_key, release, identity_kind, descriptor,
				path, binding_name, declaration_kind, is_static
			) VALUES ($1, 1, $2, 'abcdef1', 'stable', $3::jsonb, 'src/work.ts', 'work', 'function', false)
			 ON CONFLICT (project_id, logical_key, release) DO UPDATE SET path = functions.path
			 RETURNING id`,
			[projectId, logicalKey, JSON.stringify(descriptor)],
		);
		return BigInt(inserted.rows[0]?.id as string);
	};

	const utcDay = (value: Date) =>
		new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));

	const insertMetric = async (input: {
		projectId: string;
		executionTypeId: string;
		table:
			| 'function_metrics_1m'
			| 'function_metrics_daily'
			| 'execution_metrics_1m'
			| 'execution_metrics_daily';
		bucketStart: Date;
		trx?: Transaction<DB>;
	}) => {
		const organization = await query(`SELECT organization_id FROM project WHERE id = $1`, [
			input.projectId,
		]);
		const organizationId = String(organization.rows[0]?.organization_id ?? '');
		const minuteStart = new Date(Math.floor(input.bucketStart.getTime() / 60_000) * 60_000);
		const run = async (trx: Transaction<DB>) => {
			if (input.table === 'function_metrics_1m' || input.table === 'function_metrics_daily') {
				const functionId = await ensureFunction(input.projectId);
				const delta = await mergeFunctionMetricMinutes(trx, [
					{
						projectId: input.projectId,
						environment: 'production',
						functionId,
						executionTypeId: input.executionTypeId,
						measurementFormat: 'timing_full_v1',
						bucketStart: minuteStart,
						startedCalls: 1n,
						completedCalls: 1n,
						failedCalls: 0n,
						durationSampleCount: 1n,
						durationSampleSumUs: 100,
						durationSampleMinUs: 100,
						durationSampleMaxUs: 100,
						durationHistogram: [[55, 1]],
						invalidTimingCount: 0n,
					},
				]);
				await adjustMetricsStorageBytes(trx, organizationId, delta);
				if (input.table === 'function_metrics_daily') {
					await rollupFunctionMetricDay(trx, utcDay(input.bucketStart));
				}
				return;
			}

			const delta = await mergeExecutionMetricMinutes(trx, [
				{
					projectId: input.projectId,
					environment: 'production',
					release: 'abcdef1',
					executionTypeId: input.executionTypeId,
					measurementFormat: 'timing_full_v1',
					bucketStart: minuteStart,
					startedExecutions: 1n,
					completedExecutions: 1n,
					failedExecutions: 0n,
					durationSampleCount: 1n,
					durationSampleSumUs: 100,
					durationSampleMinUs: 100,
					durationSampleMaxUs: 100,
					durationHistogram: [[55, 1]],
					invalidTimingCount: 0n,
				},
			]);
			await adjustMetricsStorageBytes(trx, organizationId, delta);
			if (input.table === 'execution_metrics_daily') {
				await rollupExecutionMetricDay(trx, utcDay(input.bucketStart));
			}
		};
		if (input.trx) return run(input.trx);
		return database.transaction().execute(run);
	};

	const insertExecutionType = async (input: {
		id: string;
		projectId: string;
		organizationId: string;
		lastSeenAt: Date;
	}) => {
		await query(
			`INSERT INTO execution_types (
				id, project_id, environment, execution_key, organization_id, kind, last_seen_at
			) VALUES ($1, $2, 'production', $1, $3, 'http', $4)`,
			[input.id, input.projectId, input.organizationId, input.lastSeenAt],
		);
	};

	const insertSample = async (input: {
		organizationId: string;
		sampledAt: Date;
		usedBytes: number;
		includedBytes: number;
		plan: string;
		periodStart: Date;
		periodEnd: Date;
		spendLimitUsd?: number | null;
	}) => {
		await query(
			`INSERT INTO organization_metrics_storage_sample
				(organization_id, sampled_at, used_bytes, included_bytes, plan, period_start, period_end, spend_limit_usd)
			 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
			[
				input.organizationId,
				input.sampledAt,
				input.usedBytes,
				input.includedBytes,
				input.plan,
				input.periodStart,
				input.periodEnd,
				input.spendLimitUsd ?? null,
			],
		);
	};

	const captured = async (organizationId: string, periodStart: Date) => {
		const { rows } = await query(
			`SELECT captured_count FROM organization_recording_period_usage
			 WHERE organization_id = $1 AND period_start = $2`,
			[organizationId, periodStart],
		);
		return Number(rows[0]?.captured_count ?? 0);
	};

	const close = async () => {
		await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
		await database.destroy();
	};

	const reset = async () => {
		await query(`
			TRUNCATE organization, subscription, "user",
				function_metrics_rollup_days, execution_metrics_rollup_days CASCADE
		`);
		enqueueCalls.length = 0;
		stripe.reset();
		boxd.deleteMachine.mockClear();
		boxd.settleSandboxUsage.mockClear();
		boxd.findSnapshot.mockClear();
		boxd.findMachine.mockClear();
		boxd.createMachine.mockClear();
		boxd.deleteMachine.mockImplementation(async () => 'deleted');
		boxd.settleSandboxUsage.mockImplementation(async () => true);
		boxd.findSnapshot.mockImplementation(async () => null);
		boxd.findMachine.mockImplementation(async () => null);
		boxd.createMachine.mockImplementation(async () => {
			throw new Error('unexpected Boxd.createMachine');
		});
	};

	return {
		database,
		pool,
		query,
		schema,
		stripe,
		boxd,
		enqueueCalls,
		createOrg,
		insertSubscription,
		setSubscription,
		grant,
		grantNow,
		debit,
		debitNow,
		balances,
		ledger,
		ledgerTotal,
		seedWallet,
		usedBytes,
		metricBytes,
		insertMetric,
		insertExecutionType,
		insertSample,
		captured,
		grantIncludedPeriod,
		debitOrganizationCredits,
		loadWallet,
		canPersistMetrics,
		assertCanStartAiWork,
		fulfillTopup,
		sampleMetricsStorage,
		storageOverageInvoiceAmountCents,
		claimStorageOverageInvoice,
		listUnbilledStorageOveragePeriods,
		setMetricsStorageSpendLimit,
		recountOrganizationMetricsStorage,
		incrementRecordingPeriodUsage,
		releaseRecordingPeriodUsage,
		recordingQuotaRemaining,
		loadMetricsRetentionBuckets,
		loadRecordingRetentionBuckets,
		recordSandboxWindow,
		getOrganizationBillingPlan,
		getOrganizationUsage,
		deleteStaleExecutionTypes,
		listStaleFunctionMetricIds,
		deleteStaleFunctionMetrics,
		billStorageOveragePeriod,
		invoiceStorageOverage,
		invoiceStorageOverageFromStripeEvent,
		stampMidCyclePlanChange,
		runInvestigationJob,
		recoverStaleInvestigation,
		fulfillStripeUsageTopup,
		deleteProjectWithWorkspaces,
		processSandboxCleanupJob,
		enqueueOutstandingSandboxCleanup,
		listStaleRecordingIds,
		deleteStaleRecordings,
		findOrganizationForStripeCustomer,
		ingestFunctionMetricsBatch,
		ingestExecutionMetricsBatch,
		rollupFunctionMetricDay,
		rollupExecutionMetricDay,
		persistExecutionRecording,
		pruneExecutionRecordingRetention,
		pruneFunctionMetricsRetention,
		pruneExecutionMetricsRetention,
		metricsPruneBatchLimit,
		createRecordingSessionForUser,
		getOrCreateInvestigationWorkspace,
		TABLES,
		reset,
		close,
	};
};

export type PricingContract = Awaited<ReturnType<typeof openPricingContract>>;
