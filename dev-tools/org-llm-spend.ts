import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db/client';
import {
	OrganizationLlmUsage,
	type OrgSpendByKindRow,
} from '~db/services/organization-llm-usage-service';

const formatUsd = (amount: number): string =>
	new Intl.NumberFormat('en-US', {
		style: 'currency',
		currency: 'USD',
		minimumFractionDigits: 4,
	}).format(amount);

const formatTokens = (count: number): string => new Intl.NumberFormat('en-US').format(count);

const spendForKind = (
	rows: OrgSpendByKindRow[],
	kind: OrgSpendByKindRow['usage_kind'],
): OrgSpendByKindRow => {
	const row = rows.find((entry) => entry.usage_kind === kind);
	return (
		row ?? {
			usage_kind: kind,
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
		}
	);
};

const printUsage = (): void => {
	console.error(
		'Usage: bun dev-tools/org-llm-spend.ts <organizationId> <YYYY-MM> [--current-rates]',
	);
};

const contextId = logger.createContext();

const organizationId = process.argv[2];
const month = process.argv[3];
const showCurrentRates = process.argv.includes('--current-rates');

if (!organizationId || !month) {
	printUsage();
	process.exit(1);
}

let window: ReturnType<typeof OrganizationLlmUsage.parseMonthWindow>;
try {
	window = OrganizationLlmUsage.parseMonthWindow(month);
} catch (error) {
	console.error(error instanceof Error ? error.message : 'Invalid month');
	printUsage();
	process.exit(1);
}

const organization = await db
	.selectFrom(TABLES.Organization)
	.select(['id', 'name'])
	.where('id', '=', organizationId)
	.executeTakeFirst();

if (!organization) {
	console.error(`Organization not found: ${organizationId}`);
	process.exit(1);
}

const [totalCostUsd, spendByKind, unpricedRows] = await Promise.all([
	OrganizationLlmUsage.getOrgSpend(organizationId, window, contextId),
	OrganizationLlmUsage.getOrgSpendByKind(organizationId, window, contextId),
	OrganizationLlmUsage.findUnpricedUsageRows({ organizationId, window }, contextId),
]);

const triage = spendForKind(spendByKind, 'triage');
const investigation = spendForKind(spendByKind, 'investigation');
const conversation = spendForKind(spendByKind, 'conversation');
const ingestRedaction = spendForKind(spendByKind, 'ingest_redaction');
const ingestEmbedding = spendForKind(spendByKind, 'ingest_embedding');
const ingestGrouping = spendForKind(spendByKind, 'ingest_grouping');
const inputCostUsd = spendByKind.reduce((sum, row) => sum + row.input_cost_usd, 0);
const outputCostUsd = spendByKind.reduce((sum, row) => sum + row.output_cost_usd, 0);
const cacheReadCostUsd = spendByKind.reduce((sum, row) => sum + row.cache_read_cost_usd, 0);
const cacheWriteCostUsd = spendByKind.reduce((sum, row) => sum + row.cache_write_cost_usd, 0);
const inputTokens = spendByKind.reduce((sum, row) => sum + row.input_tokens, 0);
const outputTokens = spendByKind.reduce((sum, row) => sum + row.output_tokens, 0);
const cacheReadTokens = spendByKind.reduce((sum, row) => sum + row.cache_read_tokens, 0);
const cacheWriteTokens = spendByKind.reduce((sum, row) => sum + row.cache_write_tokens, 0);

console.log(`Organization: ${organization.name} (${organization.id})`);
console.log(`Month: ${month} (UTC)`);
console.log('');
console.log(`Total spend:              ${formatUsd(totalCostUsd)}`);
console.log(
	`Input token spend:        ${formatUsd(inputCostUsd)} (${formatTokens(inputTokens)} tokens)`,
);
console.log(
	`Output token spend:       ${formatUsd(outputCostUsd)} (${formatTokens(outputTokens)} tokens)`,
);
console.log(
	`Cache read spend:         ${formatUsd(cacheReadCostUsd)} (${formatTokens(cacheReadTokens)} tokens)`,
);
console.log(
	`Cache write spend:        ${formatUsd(cacheWriteCostUsd)} (${formatTokens(cacheWriteTokens)} tokens)`,
);
console.log('');
console.log(`Investigation spend:      ${formatUsd(investigation.cost_usd)}`);
console.log(`Investigation count:      ${formatTokens(investigation.event_count)}`);
console.log('');
console.log(`Conversation spend:       ${formatUsd(conversation.cost_usd)}`);
console.log(`Conversation count:       ${formatTokens(conversation.event_count)}`);
console.log('');
console.log(`Triage spend:             ${formatUsd(triage.cost_usd)}`);
console.log(`Triage count:             ${formatTokens(triage.event_count)}`);
console.log('');
console.log(`Ingest redaction spend:   ${formatUsd(ingestRedaction.cost_usd)}`);
console.log(`Ingest redaction count:   ${formatTokens(ingestRedaction.event_count)}`);
console.log('');
console.log(`Ingest embedding spend:   ${formatUsd(ingestEmbedding.cost_usd)}`);
console.log(`Ingest embedding count:   ${formatTokens(ingestEmbedding.event_count)}`);
console.log('');
console.log(`Ingest grouping spend:    ${formatUsd(ingestGrouping.cost_usd)}`);
console.log(`Ingest grouping count:    ${formatTokens(ingestGrouping.event_count)}`);

if (showCurrentRates) {
	const repricedTotal = await OrganizationLlmUsage.repriceOrgSpendAtCurrentRates(
		organizationId,
		window,
		contextId,
	);
	const delta = repricedTotal - totalCostUsd;
	const deltaLabel = delta >= 0 ? '+' : '';

	console.log('');
	console.log(
		`At current rates:         ${formatUsd(repricedTotal)} (${deltaLabel}${formatUsd(delta)})`,
	);
}

if (unpricedRows.length > 0) {
	console.log('');
	console.error(
		`Warning: ${unpricedRows.length} usage row(s) in this window have no matching pricing era and are excluded from totals.`,
	);
	for (const row of unpricedRows) {
		console.error(
			`  - ${row.id} (${row.usage_kind}, ${row.gateway}/${row.provider}/${row.region}/${row.canonical_model}, ${row.created_at.toISOString()})`,
		);
	}
	process.exit(2);
}

process.exit(0);
