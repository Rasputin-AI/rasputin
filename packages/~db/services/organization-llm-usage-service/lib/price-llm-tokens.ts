import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import { computeUsageRowCost } from './compute-usage-row-cost';

export const priceLlmTokens = async (
	trx: Transaction<DB>,
	input: {
		gateway: string;
		provider: string;
		region: string;
		canonicalModel: string;
		inputTokens: number;
		outputTokens: number;
		cacheReadTokens: number;
		cacheWriteTokens: number;
		at: Date;
	},
): Promise<number | null> => {
	const pricing = await trx
		.selectFrom(TABLES.ModelPricing)
		.select(['input_per_mtok', 'output_per_mtok', 'cache_read_per_mtok', 'cache_write_per_mtok'])
		.where('gateway', '=', input.gateway)
		.where('provider', '=', input.provider)
		.where('region', '=', input.region)
		.where('canonical_model', '=', input.canonicalModel)
		.where('effective_from', '<=', input.at)
		.where((eb) => eb.or([eb('effective_to', 'is', null), eb('effective_to', '>', input.at)]))
		.orderBy('effective_from', 'desc')
		.executeTakeFirst();

	if (!pricing) return null;

	return computeUsageRowCost(
		{
			input_tokens: input.inputTokens,
			output_tokens: input.outputTokens,
			cache_read_tokens: input.cacheReadTokens,
			cache_write_tokens: input.cacheWriteTokens,
		},
		pricing,
	).totalCostUsd;
};
