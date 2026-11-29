import { logger } from '~core/logger';
import type { OrganizationLlmUsageKind } from '../../../schemas';
import { computeUsageRowCost } from './compute-usage-row-cost';
import type { SpendWindow } from './month-window';
import { selectPricedUsageRows } from './priced-usage-query';

type GetOrgSpendByKindOptions = {
	useCurrentRates?: boolean;
	usageKinds?: readonly OrganizationLlmUsageKind[];
};

export type OrgSpendByKindRow = {
	usage_kind: OrganizationLlmUsageKind;
	cost_usd: number;
	event_count: number;
	input_tokens: number;
	output_tokens: number;
	cache_read_tokens: number;
	cache_write_tokens: number;
	input_cost_usd: number;
	output_cost_usd: number;
	cache_read_cost_usd: number;
	cache_write_cost_usd: number;
};

const emptyKindRow = (usageKind: OrganizationLlmUsageKind): OrgSpendByKindRow => ({
	usage_kind: usageKind,
	cost_usd: 0,
	event_count: 0,
	input_tokens: 0,
	output_tokens: 0,
	cache_read_tokens: 0,
	cache_write_tokens: 0,
	input_cost_usd: 0,
	output_cost_usd: 0,
	cache_read_cost_usd: 0,
	cache_write_cost_usd: 0,
});

export const getOrgSpendByKind = async (
	organizationId: string,
	window: SpendWindow,
	contextId: string,
	options: GetOrgSpendByKindOptions = {},
): Promise<OrgSpendByKindRow[]> => {
	const mode = options.useCurrentRates ? 'current' : 'historical';

	logger.info('Computing organization LLM spend by kind', contextId, {
		organizationId,
		from: window.from.toISOString(),
		to: window.to.toISOString(),
		mode,
	});

	const rows = await selectPricedUsageRows(
		{ organizationId, window, usageKinds: options.usageKinds },
		mode,
		contextId,
	);

	const byKind = new Map<OrganizationLlmUsageKind, OrgSpendByKindRow>();

	for (const row of rows) {
		const costs = computeUsageRowCost(row, row);
		const existing = byKind.get(row.usage_kind) ?? emptyKindRow(row.usage_kind);

		byKind.set(row.usage_kind, {
			usage_kind: row.usage_kind,
			cost_usd: existing.cost_usd + costs.totalCostUsd,
			event_count: existing.event_count + 1,
			input_tokens: existing.input_tokens + row.input_tokens,
			output_tokens: existing.output_tokens + row.output_tokens,
			cache_read_tokens: existing.cache_read_tokens + row.cache_read_tokens,
			cache_write_tokens: existing.cache_write_tokens + row.cache_write_tokens,
			input_cost_usd: existing.input_cost_usd + costs.inputCostUsd,
			output_cost_usd: existing.output_cost_usd + costs.outputCostUsd,
			cache_read_cost_usd: existing.cache_read_cost_usd + costs.cacheReadCostUsd,
			cache_write_cost_usd: existing.cache_write_cost_usd + costs.cacheWriteCostUsd,
		});
	}

	const result = [...byKind.values()];

	logger.info('Computed organization LLM spend by kind', contextId, {
		organizationId,
		usageRowCount: rows.length,
		kinds: result.map((row) => ({
			usage_kind: row.usage_kind,
			cost_usd: row.cost_usd,
			event_count: row.event_count,
		})),
	});

	return result;
};
