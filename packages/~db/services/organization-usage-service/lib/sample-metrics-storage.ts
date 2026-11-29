import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import { isEntitledSubscriptionStatus, resolveBillingPlan } from '~core/lib';
import { logger } from '~core/logger';
import env from '~env';
import { type DB, db } from '../../..';
import { loadEffectiveSubscriptions } from './load-effective-subscription';

const hourStart = (now: Date) => {
	const sampled = new Date(now);
	sampled.setUTCMinutes(0, 0, 0);
	return sampled;
};

const loadStorageRows = async (trx: Transaction<DB>) => {
	return trx
		.selectFrom(`${TABLES.OrganizationMetricsStorage} as storage`)
		.innerJoin(`${TABLES.Organization} as org`, 'org.id', 'storage.organization_id')
		.leftJoin(
			`${TABLES.OrganizationBillingSettings} as settings`,
			'settings.organization_id',
			'org.id',
		)
		.select([
			'org.id as organization_id',
			'storage.used_bytes',
			'settings.metrics_storage_spend_limit_usd as spend_limit_usd',
		])
		.where('org.usage_exempt', '=', false)
		.execute();
};

export const sampleMetricsStorage = async (
	contextId: string,
	now = new Date(),
): Promise<number> => {
	if (!env.features.stripe) return 0;

	const sampledAt = hourStart(now);

	return db.transaction().execute(async (trx) => {
		const [rows, subscriptions] = await Promise.all([
			loadStorageRows(trx),
			loadEffectiveSubscriptions(trx),
		]);

		const values = rows.flatMap((row) => {
			const subscription = subscriptions.get(row.organization_id);
			if (!subscription || !isEntitledSubscriptionStatus(subscription.status)) return [];
			if (!subscription.periodStart || !subscription.periodEnd) return [];

			const resolved = resolveBillingPlan({
				usageExempt: false,
				plan: subscription.plan,
				subscriptionStatus: subscription.status,
			});

			return [
				{
					organization_id: row.organization_id,
					sampled_at: sampledAt,
					used_bytes: row.used_bytes,
					included_bytes: resolved.plan.includedMetricsBytes,
					plan: resolved.plan.name,
					period_start: subscription.periodStart,
					period_end: subscription.periodEnd,
					spend_limit_usd: row.spend_limit_usd,
				},
			];
		});

		if (values.length > 0) {
			await trx
				.insertInto(TABLES.OrganizationMetricsStorageSample)
				.values(values)
				.onConflict((conflict) => conflict.columns(['organization_id', 'sampled_at']).doNothing())
				.execute();
		}

		logger.info('Sampled organization metrics storage', contextId, {
			sampledAt,
			inserted: values.length,
		});

		return values.length;
	});
};
