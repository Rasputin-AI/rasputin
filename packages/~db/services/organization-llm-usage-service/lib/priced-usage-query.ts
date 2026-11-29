import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { OrganizationLlmUsageKind } from '../../../schemas';
import type { SpendWindow } from './month-window';

type PricingJoinMode = 'historical' | 'current';

type UsageQueryScope = {
	organizationId?: string;
	window?: SpendWindow;
	usageKinds?: readonly OrganizationLlmUsageKind[];
};

export type PricedUsageRow = {
	id: string;
	organization_id: string;
	usage_kind: OrganizationLlmUsageKind;
	input_tokens: number;
	output_tokens: number;
	cache_read_tokens: number;
	cache_write_tokens: number;
	created_at: Date;
	input_per_mtok: number;
	output_per_mtok: number;
	cache_read_per_mtok: number;
	cache_write_per_mtok: number;
};

export type UnpricedUsageRow = {
	id: string;
	organization_id: string;
	usage_kind: OrganizationLlmUsageKind;
	gateway: string;
	provider: string;
	region: string;
	canonical_model: string;
	created_at: Date;
};

const applyUsageScope = <
	T extends {
		where: (
			column: 'u.organization_id' | 'u.created_at',
			op: '=' | '>=' | '<',
			value: string | Date,
		) => T;
	},
>(
	query: T,
	scope: UsageQueryScope,
): T => {
	let scoped = query;

	if (scope.organizationId) {
		scoped = scoped.where('u.organization_id', '=', scope.organizationId);
	}

	if (scope.window) {
		scoped = scoped
			.where('u.created_at', '>=', scope.window.from)
			.where('u.created_at', '<', scope.window.to);
	}

	return scoped;
};

const buildPricedUsageQuery = (mode: PricingJoinMode) =>
	db
		.selectFrom(`${TABLES.OrganizationLlmUsage} as u`)
		.innerJoin(`${TABLES.ModelPricing} as p`, (join) => {
			const scoped = join
				.onRef('p.gateway', '=', 'u.gateway')
				.onRef('p.provider', '=', 'u.provider')
				.onRef('p.region', '=', 'u.region')
				.onRef('p.canonical_model', '=', 'u.canonical_model');

			if (mode === 'current') {
				return scoped.on('p.effective_to', 'is', null);
			}

			return scoped
				.on((eb) => eb('u.created_at', '>=', eb.ref('p.effective_from')))
				.on((eb) =>
					eb.or([
						eb('p.effective_to', 'is', null),
						eb('u.created_at', '<', eb.ref('p.effective_to')),
					]),
				);
		})
		.select([
			'u.id',
			'u.organization_id',
			'u.usage_kind',
			'u.input_tokens',
			'u.output_tokens',
			'u.cache_read_tokens',
			'u.cache_write_tokens',
			'u.created_at',
			'p.input_per_mtok',
			'p.output_per_mtok',
			'p.cache_read_per_mtok',
			'p.cache_write_per_mtok',
		]);

const buildUnpricedUsageQuery = () =>
	db
		.selectFrom(`${TABLES.OrganizationLlmUsage} as u`)
		.leftJoin(`${TABLES.ModelPricing} as p`, (join) =>
			join
				.onRef('p.gateway', '=', 'u.gateway')
				.onRef('p.provider', '=', 'u.provider')
				.onRef('p.region', '=', 'u.region')
				.onRef('p.canonical_model', '=', 'u.canonical_model')
				.on((eb) => eb('u.created_at', '>=', eb.ref('p.effective_from')))
				.on((eb) =>
					eb.or([
						eb('p.effective_to', 'is', null),
						eb('u.created_at', '<', eb.ref('p.effective_to')),
					]),
				),
		)
		.select([
			'u.id',
			'u.organization_id',
			'u.usage_kind',
			'u.gateway',
			'u.provider',
			'u.region',
			'u.canonical_model',
			'u.created_at',
		])
		.where('p.id', 'is', null)
		.orderBy('u.created_at', 'asc');

export const selectPricedUsageRows = async (
	scope: UsageQueryScope,
	mode: PricingJoinMode,
	contextId: string,
): Promise<PricedUsageRow[]> => {
	logger.debug('Selecting priced usage rows', contextId, { scope, mode });

	let query = applyUsageScope(buildPricedUsageQuery(mode), scope);
	if (scope.usageKinds && scope.usageKinds.length > 0) {
		query = query.where('u.usage_kind', 'in', [...scope.usageKinds]);
	}

	const rows = await query.execute();

	logger.debug('Selected priced usage rows', contextId, { rowCount: rows.length });

	return rows;
};

export const selectUnpricedUsageRows = async (
	scope: UsageQueryScope,
	contextId: string,
): Promise<UnpricedUsageRow[]> => {
	logger.debug('Selecting unpriced usage rows', contextId, { scope });

	const rows = await applyUsageScope(buildUnpricedUsageQuery(), scope).execute();

	logger.debug('Selected unpriced usage rows', contextId, { rowCount: rows.length });

	return rows;
};
