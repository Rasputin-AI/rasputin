import { HOUR_MS } from '~core/constants';
import { isRecord } from '~utils/is-record';

const RATE_CACHE_MS = 12 * HOUR_MS;
const cached = new Map<string, { rate: number; at: number }>();

export const usdPerCurrencyUnit = async (currency: string): Promise<number | null> => {
	const code = currency.trim().toUpperCase();
	if (!code) return null;
	if (code === 'USD') return 1;

	const hit = cached.get(code);
	if (hit && Date.now() - hit.at < RATE_CACHE_MS) return hit.rate;

	const response = await fetch(
		`https://api.frankfurter.app/latest?from=${encodeURIComponent(code)}&to=USD`,
	);
	if (!response.ok) return null;

	const body: unknown = await response.json();
	if (!isRecord(body) || !isRecord(body.rates) || typeof body.rates.USD !== 'number') return null;

	const rate = body.rates.USD;
	if (!Number.isFinite(rate) || rate <= 0) return null;

	cached.set(code, { rate, at: Date.now() });
	return rate;
};
