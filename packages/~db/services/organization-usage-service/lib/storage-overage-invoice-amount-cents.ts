import { TABLES } from '~core/constants';
import { capStorageOverageUsd, storageOverageUsdForPeriod } from '~core/lib';
import { db } from '../../..';

export const storageOverageInvoiceAmountCents = async (
	organizationId: string,
	from: Date,
	to: Date,
): Promise<number> => {
	const samples = await db
		.selectFrom(TABLES.OrganizationMetricsStorageSample)
		.select(['used_bytes', 'included_bytes', 'spend_limit_usd', 'sampled_at'])
		.where('organization_id', '=', organizationId)
		.where('period_start', '=', from)
		.where('period_end', '=', to)
		.where('sampled_at', '>=', from)
		.where('sampled_at', '<', to)
		.orderBy('sampled_at', 'asc')
		.execute();

	const lastSample = samples.at(-1);
	const spendLimitUsd =
		lastSample?.spend_limit_usd == null ? null : Number(lastSample.spend_limit_usd);

	const overageUsd = capStorageOverageUsd(
		storageOverageUsdForPeriod(
			samples.map((sample) => ({
				usedBytes: Number(sample.used_bytes),
				includedBytes: Number(sample.included_bytes),
			})),
			from,
			to,
		),
		spendLimitUsd,
	);

	if (overageUsd <= 0) return 0;
	return Math.round(overageUsd * 100);
};
