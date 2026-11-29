const RESERVE_STOCK = 'reserveStock()';

export const ERROR_MESSAGES = [
	'Inventory service timed out.',
	'Payment provider unavailable.',
	'Cart total mismatch.',
] as const;

export const METRICS_ROUTE = 'POST /api/checkout';

export type MetricsStageId = 'priceCart' | 'reserveStock' | 'chargePayment';
export type MetricsAverages = Record<MetricsStageId, number>;

export const METRICS_BASE_AVERAGES: MetricsAverages = {
	priceCart: 42,
	reserveStock: 810,
	chargePayment: 95,
};

export const METRICS_STAGE_NAMES: Record<MetricsStageId, string> = {
	priceCart: 'priceCart()',
	reserveStock: RESERVE_STOCK,
	chargePayment: 'chargePayment()',
};

export const RECORDING_CALLS = [
	{ id: 'handleCheckout', name: 'handleCheckout()' },
	{ id: 'reserveStock', name: RESERVE_STOCK },
	{ id: 'chargePayment', name: 'chargePayment()' },
] as const;

export const RECORDING_CAPTURES = [
	{ sku: 'WLK-42-L', holdId: 'hold-9c2' },
	{ sku: 'TEE-87-M', holdId: 'hold-b14' },
	{ sku: 'JKT-15-S', holdId: 'hold-d76' },
] as const;
