import type { BillingBlockCode } from '../constants';

export const isBillingBlockCode = (value: unknown): value is BillingBlockCode =>
	value === 'insufficient_usage';
