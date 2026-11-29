import { GIB_BYTES } from './gib-bytes';

export type BillingPlan = (typeof BILLING_PLANS)[number];
export type BillingPlanName = BillingPlan['name'];
export type PaidBillingPlan = (typeof PAID_BILLING_PLANS)[number];

export type BillingBlockCode = (typeof BILLING_BLOCK_CODES)[number];

const BILLING_BLOCK_CODES = ['insufficient_usage'] as const;

export const USAGE_TOPUP_METADATA_TYPE = 'usage_topup';
export const STORAGE_OVERAGE_METADATA_TYPE = 'metrics_storage_overage';

export const ENTITLED_SUBSCRIPTION_STATUSES = ['active', 'trialing', 'past_due'] as const;

export const USAGE_TOPUP = {
	minCreditUsd: 5,
} as const;

export const STORAGE_OVERAGE_USD_PER_GB_MONTH = 0.5;

export const BILLABLE_LLM_USAGE_KINDS = ['investigation', 'conversation'] as const;

export const BILLING_BLOCK_MESSAGE = {
	insufficient_usage: 'Your organization has used its usage credits this period.',
} as const satisfies Record<BillingBlockCode, string>;

export const AI_WORK_BLOCK_MESSAGE = {
	insufficient_usage: BILLING_BLOCK_MESSAGE.insufficient_usage,
} as const satisfies Record<BillingBlockCode, string>;

export const FREE_PLAN = {
	name: 'free',
	displayName: 'Free',
	monthlyPriceUsd: 0,
	includedUsageUsd: 1,
	includedMetricsBytes: GIB_BYTES,
	recordingRetentionDays: 1,
	recordingQuotaPerPeriod: 10,
	metricsMinuteRetentionDays: 1,
	metricsDailyRetentionDays: 7,
} as const;

export const PRO_PLAN = {
	name: 'pro',
	displayName: 'Pro',
	monthlyPriceUsd: 29,
	includedUsageUsd: 10,
	stripeLookupKey: 'rasputin_pro_monthly_v2',
	includedMetricsBytes: 5 * GIB_BYTES,
	recordingRetentionDays: 7,
	recordingQuotaPerPeriod: 100,
	metricsMinuteRetentionDays: 7,
	metricsDailyRetentionDays: 30,
} as const;

export const SCALE_PLAN = {
	name: 'scale',
	displayName: 'Scale',
	monthlyPriceUsd: 99,
	includedUsageUsd: 40,
	stripeLookupKey: 'rasputin_scale_monthly',
	includedMetricsBytes: 15 * GIB_BYTES,
	recordingRetentionDays: 14,
	recordingQuotaPerPeriod: 1000,
	metricsMinuteRetentionDays: 14,
	metricsDailyRetentionDays: 90,
} as const;

export const PAID_BILLING_PLANS = [PRO_PLAN, SCALE_PLAN] as const;

export const BILLING_PLANS = [FREE_PLAN, PRO_PLAN, SCALE_PLAN] as const;
