import {
	BILLING_PLANS,
	type BillingPlan,
	type BillingPlanName,
	FREE_PLAN,
	STORAGE_OVERAGE_USD_PER_GB_MONTH,
} from '~core/constants';
import { formatGib } from './format-gib';
import { formatPlanDays } from './format-plan-days';

type PricingPlanFeature = {
	text: string;
	subtext?: string;
};

type PricingPlanCard = {
	name: BillingPlanName;
	title: string;
	description: string;
	priceUsd: number;
	features: PricingPlanFeature[];
};

const PLAN_DESCRIPTIONS: Record<BillingPlanName, string> = {
	free: 'For solo developers and side projects.',
	pro: 'For small teams and growing projects.',
	scale: 'For teams running applications at scale in production.',
};

const planFeatures = (plan: BillingPlan): PricingPlanFeature[] => [
	{ text: 'Unlimited projects' },
	{
		text:
			plan.name === FREE_PLAN.name
				? `$${plan.includedUsageUsd} AI and sandbox credits`
				: `$${plan.includedUsageUsd} AI and sandbox credits per month`,
	},
	{
		text: `${formatGib(plan.includedMetricsBytes)} metrics storage included`,
		subtext:
			plan.name === FREE_PLAN.name
				? undefined
				: `then $${STORAGE_OVERAGE_USD_PER_GB_MONTH} per GB-month`,
	},
	{ text: `${plan.recordingQuotaPerPeriod} on-demand recordings per month` },
	{ text: `${formatPlanDays(plan.recordingRetentionDays)} recording retention` },
	{
		text: `${formatPlanDays(plan.metricsMinuteRetentionDays)} minute-level metric retention`,
	},
	{ text: `${formatPlanDays(plan.metricsDailyRetentionDays)} daily metric retention` },
];

export const pricingPlanCards = (): PricingPlanCard[] => {
	return BILLING_PLANS.map((plan) => ({
		name: plan.name,
		title: plan.displayName,
		description: PLAN_DESCRIPTIONS[plan.name],
		priceUsd: plan.monthlyPriceUsd,
		features: planFeatures(plan),
	}));
};
