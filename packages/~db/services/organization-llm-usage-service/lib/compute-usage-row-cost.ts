type UsageTokenCounts = {
	input_tokens: number;
	output_tokens: number;
	cache_read_tokens: number;
	cache_write_tokens: number;
};

type PricingRates = {
	input_per_mtok: number;
	output_per_mtok: number;
	cache_read_per_mtok: number;
	cache_write_per_mtok: number;
};

type UsageCostBreakdown = {
	totalCostUsd: number;
	inputCostUsd: number;
	outputCostUsd: number;
	cacheReadCostUsd: number;
	cacheWriteCostUsd: number;
};

export const computeUsageRowCost = (
	usage: UsageTokenCounts,
	pricing: PricingRates,
): UsageCostBreakdown => {
	const inputCostUsd = (usage.input_tokens * pricing.input_per_mtok) / 1_000_000;
	const outputCostUsd = (usage.output_tokens * pricing.output_per_mtok) / 1_000_000;
	const cacheReadCostUsd = (usage.cache_read_tokens * pricing.cache_read_per_mtok) / 1_000_000;
	const cacheWriteCostUsd = (usage.cache_write_tokens * pricing.cache_write_per_mtok) / 1_000_000;

	return {
		inputCostUsd,
		outputCostUsd,
		cacheReadCostUsd,
		cacheWriteCostUsd,
		totalCostUsd: inputCostUsd + outputCostUsd + cacheReadCostUsd + cacheWriteCostUsd,
	};
};
