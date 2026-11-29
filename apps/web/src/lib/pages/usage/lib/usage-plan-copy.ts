import { FREE_PLAN, SCALE_PLAN } from '~core/constants';
import type { OrganizationUsageSchema } from '~core/data-types';
import { billingPlanByName } from '~core/lib/billing-plan-by-name';
import { daysUntil, formatBillingDate } from './format-billing-date';

export const usagePlanName = (usage: OrganizationUsageSchema): string => {
	if (usage.usageExempt) return 'Custom';
	return billingPlanByName(usage.plan)?.displayName ?? FREE_PLAN.displayName;
};

export const usagePlanPriceUsd = (usage: OrganizationUsageSchema): number | null => {
	if (usage.usageExempt) return null;
	return billingPlanByName(usage.plan)?.monthlyPriceUsd ?? FREE_PLAN.monthlyPriceUsd;
};

export const usagePlanRenewal = (usage: OrganizationUsageSchema): string | null => {
	if (usage.usageExempt) return null;

	const date = formatBillingDate(usage.periodEnd);

	if (!usage.entitled) {
		return date ? `Credits and recordings reset on ${date}` : null;
	}

	if (usage.plan === SCALE_PLAN.name && usage.stripeScheduleId) {
		return date ? `Changes to Pro on ${date}` : 'Changes to Pro at period end';
	}

	if (usage.cancelAtPeriodEnd) {
		return date ? `Cancels on ${date}` : 'Cancels at period end';
	}

	if (usage.subscriptionStatus === 'past_due') {
		return date ? `Payment past due · period ends ${date}` : 'Payment past due';
	}

	return date ? `Renews on ${date}` : null;
};

export const usagePlanCountdown = (usage: OrganizationUsageSchema): string | null => {
	if (usage.usageExempt) return null;

	const days = daysUntil(usage.periodEnd);
	if (days === null) return null;
	if (days <= 0) return 'today';
	if (days === 1) return '1 day left';
	return `${days} days left`;
};
